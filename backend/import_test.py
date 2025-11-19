import importlib, traceback, sys

try:
    m = importlib.import_module('app.main')
    print('MODULE IMPORTED. public attributes:', [a for a in dir(m) if not a.startswith('_')])
except Exception:
    traceback.print_exc()
    sys.exit(1)
