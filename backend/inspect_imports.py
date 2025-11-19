import sys, traceback, importlib

print('sys.path[0..3]=', sys.path[:4])
print('pre-existing sys.modules keys starting with app:', [k for k in sys.modules.keys() if k.startswith('app')])

try:
    pkg = importlib.import_module('app')
    print('\nImported package `app` ->', getattr(pkg, '__file__', None), 'attrs:', [a for a in dir(pkg) if not a.startswith('_')])
except Exception:
    traceback.print_exc()

try:
    m = importlib.import_module('app.main')
    print('\nImported module app.main ->', getattr(m, '__file__', None))
    for k,v in m.__dict__.items():
        if not k.startswith('_'):
            print('attr:', k, 'type=', type(v))
except Exception:
    traceback.print_exc()
