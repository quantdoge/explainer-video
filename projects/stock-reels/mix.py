"""mix_master with FFT convolution: same result as np.convolve, but seconds instead of minutes on 40 s reels."""
import runpy, sys
from pathlib import Path
import numpy as np
from scipy.signal import fftconvolve
_direct = np.convolve
np.convolve = lambda a, v, mode="full": _direct(a, v, mode) if min(len(a), len(v)) < 500 else fftconvolve(a, v, mode)
script = Path(__file__).parents[2] / "core/audio/mix_master.py"
sys.path.insert(0, str(script.parent))
sys.argv[0] = str(script)
runpy.run_path(str(script), run_name="__main__")
