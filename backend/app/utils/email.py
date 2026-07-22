"""SMTP email utility with simulation fallback."""

import asyncio
import logging
import re
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.core.config import settings

logger = logging.getLogger("sentinel.email")

EMAIL_RE = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")


def is_valid_email(address: str) -> bool:
    return bool(EMAIL_RE.match(address.strip()))


def validate_recipients(recipients: list[str]) -> list[str]:
    cleaned = [r.strip() for r in recipients if r and r.strip()]
    if not cleaned:
        raise ValueError("At least one recipient email is required.")
    invalid = [r for r in cleaned if not is_valid_email(r)]
    if invalid:
        raise ValueError(f"Invalid email address(es): {', '.join(invalid)}")
    return cleaned


def get_smtp_config() -> dict:
    configured = bool(settings.SMTP_USER and settings.SMTP_PASSWORD)
    user = settings.SMTP_USER
    masked = ""
    if user:
        parts = user.split("@")
        masked = f"{parts[0][:2]}***@{parts[1]}" if len(parts) == 2 else "***"
    return {
        "configured": configured,
        "smtp_host": settings.SMTP_HOST,
        "smtp_port": settings.SMTP_PORT,
        "smtp_user": masked,
        "smtp_from": settings.SMTP_FROM or user or "",
        "simulation_mode": not configured,
    }


def _send_email_sync(to_addresses: list[str], subject: str, body: str) -> dict:
    recipients = validate_recipients(to_addresses)

    if not settings.SMTP_USER or not settings.SMTP_PASSWORD:
        logger.warning(
            "SMTP not configured — email NOT sent (simulation only) to %s: %s",
            recipients,
            subject,
        )
        return {
            "simulated": True,
            "smtp_configured": False,
            "recipients": recipients,
            "subject": subject,
            "message": (
                "Email was NOT sent — SMTP is not configured. "
                "Add SMTP_USER and SMTP_PASSWORD (Gmail App Password) to your .env file, then restart the backend."
            ),
        }

    from_address = settings.SMTP_USER
    if settings.SMTP_FROM and settings.SMTP_FROM != "alerts@sentinel.ai":
        from_address = settings.SMTP_FROM
    elif settings.SMTP_HOST == "smtp.gmail.com":
        from_address = settings.SMTP_USER

    msg = MIMEMultipart()
    msg["From"] = from_address
    msg["To"] = ", ".join(recipients)
    msg["Subject"] = subject
    msg.attach(MIMEText(body, "plain", "utf-8"))

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(from_address, recipients, msg.as_string())
    except smtplib.SMTPAuthenticationError as e:
        logger.error("SMTP authentication failed: %s", e)
        raise ValueError(
            "Gmail rejected login. Use an App Password (not your normal password). "
            "Enable 2FA on Google Account → Security → App passwords."
        ) from e
    except smtplib.SMTPException as e:
        logger.error("SMTP error: %s", e)
        raise ValueError(f"SMTP error: {e}") from e

    logger.info("Email sent to %s: %s", recipients, subject)
    return {
        "simulated": False,
        "smtp_configured": True,
        "recipients": recipients,
        "subject": subject,
        "message": f"Email delivered to {', '.join(recipients)}",
    }


async def send_email(to_addresses: list[str], subject: str, body: str) -> dict:
    return await asyncio.to_thread(_send_email_sync, to_addresses, subject, body)
