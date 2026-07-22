"""Background worker — processes detection queue from Redis with batch support."""

import asyncio
import json
import logging
import time

from app.core.config import settings
from app.core.database import connect_db, close_db
from app.core.redis import connect_redis, close_redis, get_redis
from app.services.log_collector import DETECTION_QUEUE
from app.services.pipeline import pipeline

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("sentinel-worker")

METRICS_KEY = settings.WORKER_METRICS_KEY


async def update_metrics(processed: int, errors: int) -> None:
    try:
        redis = get_redis()
        await redis.hincrby(METRICS_KEY, "processed", processed)
        await redis.hincrby(METRICS_KEY, "errors", errors)
        await redis.hset(METRICS_KEY, mapping={"last_heartbeat": str(int(time.time()))})
    except Exception:
        logger.exception("Failed to update worker metrics")


async def process_queue_item(payload: str) -> bool:
    try:
        data = json.loads(payload)
        source_ip = data.get("source_ip")
        if source_ip:
            alert_ids = await pipeline.process_source_ip(source_ip)
            if alert_ids:
                logger.info("Worker created %d alert(s) for %s", len(alert_ids), source_ip)
        return True
    except Exception:
        logger.exception("Failed to process queue item: %s", payload)
        return False


async def worker_loop() -> None:
    logger.info("SENTINEL AI detection worker started (batch=%d)", settings.WORKER_BATCH_SIZE)
    redis = get_redis()
    batch_size = settings.WORKER_BATCH_SIZE

    while True:
        try:
            batch: list[str] = []
            for _ in range(batch_size):
                result = await redis.brpop(DETECTION_QUEUE, timeout=1)
                if result:
                    _, payload = result
                    batch.append(payload)
                else:
                    break

            if not batch:
                await asyncio.sleep(0.5)
                continue

            processed = 0
            errors = 0
            for payload in batch:
                ok = await process_queue_item(payload)
                if ok:
                    processed += 1
                else:
                    errors += 1

            await update_metrics(processed, errors)
            logger.info("Batch complete: %d processed, %d errors", processed, errors)

        except asyncio.CancelledError:
            break
        except Exception:
            logger.exception("Worker loop error")
            await asyncio.sleep(1)


async def main() -> None:
    await connect_db()
    await connect_redis()
    try:
        await worker_loop()
    finally:
        await close_redis()
        await close_db()


if __name__ == "__main__":
    asyncio.run(main())
