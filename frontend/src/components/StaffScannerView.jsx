import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Zap,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { api } from '../api';

export default function StaffScannerView({ user, mealsData, onRefresh }) {
  const [manualToken, setManualToken] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scannerError, setScannerError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cameraAvailable, setCameraAvailable] = useState(true);

  const scannerRef = useRef(null);
  const isScanningRef = useRef(false);

  // Extract all active OPTED_IN passes from all meals for Quick Demo Queue
  const activeOptedInPasses = [];
  if (mealsData?.meals) {
    mealsData.meals.forEach((meal) => {
      const passes = meal.active_bookings || [];
      passes.forEach((bk) => {
        if (bk.status === 'OPTED_IN' && !activeOptedInPasses.some((p) => p.booking_id === bk.booking_id)) {
          activeOptedInPasses.push({
            ...bk,
            meal_name: meal.name,
            slot: meal.slot,
            price: meal.price,
            date: meal.date
          });
        }
      });
      if (meal.booking && meal.booking.status === 'OPTED_IN' && !activeOptedInPasses.some((p) => p.booking_id === meal.booking.booking_id)) {
        activeOptedInPasses.push({
          ...meal.booking,
          meal_name: meal.name,
          slot: meal.slot,
          price: meal.price,
          date: meal.date
        });
      }
    });
  }

  // Cleanup scanner on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current && isScanningRef.current) {
        scannerRef.current
          .stop()
          .catch((err) => console.log('Error stopping scanner on unmount:', err));
      }
    };
  }, []);

  const startScanner = async () => {
    setScannerError('');
    setScanning(true);
    setScanResult(null);

    try {
      if (!scannerRef.current) {
        scannerRef.current = new Html5Qrcode('qr-reader');
      }

      const qrConfig = { fps: 10, qrbox: { width: 250, height: 250 } };

      await scannerRef.current.start(
        { facingMode: 'environment' },
        qrConfig,
        (decodedText) => {
          // Successfully scanned QR!
          handleVerifyToken(decodedText);
          stopScanner();
        },
        (errorMessage) => {
          // Frame parse error - ignore standard noise
        }
      );
      isScanningRef.current = true;
    } catch (err) {
      console.error('Camera start error:', err);
      setCameraAvailable(false);
      setScannerError(
        'Unable to access camera (permission denied or no camera device found). You can use the Quick Demo Queue or paste a QR token below!'
      );
      setScanning(false);
      isScanningRef.current = false;
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current && isScanningRef.current) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.error('Stop scanner error:', err);
      } finally {
        isScanningRef.current = false;
        setScanning(false);
      }
    } else {
      setScanning(false);
    }
  };

  const handleVerifyToken = async (token) => {
    const targetToken = (token || manualToken).trim();
    if (!targetToken) {
      setScanResult({
        type: 'error',
        message: 'Please paste or enter a QR token string'
      });
      return;
    }

    setLoading(true);
    setScanResult(null);

    try {
      const res = await api.scanQr(targetToken);
      setScanResult({
        type: 'success',
        message: res.message,
        redemption: res.redemption
      });
      setManualToken('');
      onRefresh();
    } catch (err) {
      console.error('Scan error:', err);
      const isReplay = err.status === 409 || err.message?.includes('ALREADY');
      setScanResult({
        type: isReplay ? 'conflict' : 'error',
        message: err.message || 'QR verification failed',
        data: err.data
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="glass-panel p-6 rounded-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Staff Counter Mode
              </span>
              <span className="text-xs text-slate-400">Rajendra Prasad Hall of Residence</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
              Mess Counter Pass Scanner & Redemption
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Single-use plate redemption & duplicate-serving gate. Meals are pre-paid at Opt-In. At cutoff, Opted-In count equals the exact locked kitchen prep count.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-right">
            <div className="text-xs text-slate-400 font-medium">Logged in Staff</div>
            <div className="text-sm font-bold text-emerald-400">{user?.name}</div>
            <div className="text-[11px] font-mono text-slate-500">{user?.roll_no}</div>
          </div>
        </div>
      </div>

      {/* Prominent Verification / Rejection Banner */}
      {scanResult && (
        <div
          className={`p-5 rounded-2xl border text-sm transition-all duration-300 animate-in fade-in ${
            scanResult.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : scanResult.type === 'conflict'
              ? 'bg-red-500/15 border-red-500/40 text-red-200'
              : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {scanResult.type === 'success' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
            ) : scanResult.type === 'conflict' ? (
              <XCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1">
              <div className="font-extrabold text-base flex items-center justify-between">
                <span>
                  {scanResult.type === 'success'
                    ? 'Plate Verified & Redeemed (Pre-paid at Opt-In)'
                    : scanResult.type === 'conflict'
                    ? 'DUPLICATE SCAN REJECTED (REPLAY ATTACK PREVENTED)'
                    : 'INVALID OR TAMPERED QR CODE'}
                </span>
                <button
                  onClick={() => setScanResult(null)}
                  className="text-slate-400 hover:text-white text-xs font-normal"
                >
                  ✕ Close
                </button>
              </div>

              <p className="mt-1 text-xs opacity-90">{scanResult.message}</p>

              {scanResult.redemption && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-emerald-500/20 text-xs">
                  <div>
                    <span className="text-emerald-400/80 block text-[10px] uppercase font-semibold">
                      Student
                    </span>
                    <span className="font-bold text-white">
                      {scanResult.redemption.student_name} ({scanResult.redemption.roll_no})
                    </span>
                  </div>
                  <div>
                    <span className="text-emerald-400/80 block text-[10px] uppercase font-semibold">
                      Meal & Pre-Paid Status
                    </span>
                    <span className="font-bold text-white">
                      {scanResult.redemption.meal_name} — ₹{scanResult.redemption.price_billed || scanResult.redemption.price || 0} (Pre-paid)
                    </span>
                  </div>
                  <div>
                    <span className="text-emerald-400/80 block text-[10px] uppercase font-semibold">
                      Total Billed (Accurate)
                    </span>
                    <span className="font-bold text-white">
                      ₹{scanResult.redemption.total_billed_to_date}
                    </span>
                  </div>
                  <div>
                    <span className="text-emerald-400/80 block text-[10px] uppercase font-semibold">
                      Remaining Deposit
                    </span>
                    <span className="font-bold text-emerald-300">
                      ₹{scanResult.redemption.remaining_deposit}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Camera Scanner */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Optical Camera Scanner
                  </h3>
                  <p className="text-xs text-slate-400">
                    Point student device QR at camera
                  </p>
                </div>
              </div>

              {scanning ? (
                <button
                  onClick={stopScanner}
                  className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Stop Camera</span>
                </button>
              ) : (
                <button
                  onClick={startScanner}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-md shadow-indigo-500/20 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  <span>Start Camera</span>
                </button>
              )}
            </div>

            {/* Video preview / placeholder container */}
            <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 relative min-h-[260px] flex items-center justify-center">
              <div id="qr-reader" className="w-full"></div>

              {!scanning && (
                <div className="text-center p-6 space-y-2">
                  <QrCode className="w-12 h-12 text-slate-600 mx-auto" />
                  <div className="text-xs text-slate-400 font-medium">
                    Camera preview inactive
                  </div>
                  <p className="text-[11px] text-slate-500 max-w-xs">
                    Click "Start Camera" to scan passes directly, or paste a token below.
                  </p>
                </div>
              )}
            </div>

            {scannerError && (
              <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{scannerError}</span>
              </div>
            )}
          </div>

          {/* Manual Token Fallback */}
          <div className="mt-6 pt-4 border-t border-slate-800">
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Or Enter / Paste QR Token:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste signed qr_token (e.g. eyJib29raW5nX2lkI...)"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-indigo-500 text-xs text-white placeholder-slate-500 outline-none transition"
              />
              <button
                onClick={() => handleVerifyToken(manualToken)}
                disabled={loading || !manualToken.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-500/20 disabled:opacity-50 transition cursor-pointer flex items-center gap-1.5"
              >
                {loading ? 'Verifying...' : 'Verify Plate'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Quick Demo Queue */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Quick Demo Queue (Live Passes)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Pre-seeded active passes ready for 1-click test scan
                  </p>
                </div>
              </div>

              <button
                onClick={onRefresh}
                title="Refresh Queue"
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 mb-4">
              Judges can click <strong>"Verify Plate"</strong> on any opted-in pass to test single-use redemption and duplicate-serving rejection without a webcam. At cutoff, the Opted-In count equals the exact locked kitchen prep count (zero food wastage).
            </p>

            {/* Passes List */}
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {activeOptedInPasses.length === 0 ? (
                <div className="p-8 rounded-xl bg-slate-900/60 border border-slate-800 text-center">
                  <ShieldCheck className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <div className="text-xs text-slate-400 font-medium">
                    No active OPTED_IN passes right now
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Switch to a Boarder persona to opt into a meal, then return here to scan!
                  </p>
                </div>
              ) : (
                activeOptedInPasses.map((pass) => (
                  <div
                    key={pass.booking_id}
                    className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">
                          {pass.student_name || pass.roll_no}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-400">
                          {pass.roll_no}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        <span className="font-semibold text-indigo-400">{pass.slot}</span> •{' '}
                        <span>{pass.meal_name || 'RP Hall Dining'}</span> •{' '}
                        <span className="text-amber-400 font-bold">₹{pass.price} (Pre-paid)</span>
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        ID: {pass.booking_id}
                      </div>
                    </div>

                    <button
                      onClick={() => handleVerifyToken(pass.qr_token)}
                      disabled={loading}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-500/20 transition cursor-pointer flex items-center gap-1 shrink-0"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Verify Plate</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Scanning the same pass a second time triggers an automatic HTTP 409 rejection.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
