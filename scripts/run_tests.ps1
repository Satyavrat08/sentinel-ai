# Run SENTINEL AI backend test suite
Set-Location "$PSScriptRoot\..\backend"
python -m pip install -r requirements-dev.txt -q
python -m pytest tests/ -v --tb=short
exit $LASTEXITCODE
