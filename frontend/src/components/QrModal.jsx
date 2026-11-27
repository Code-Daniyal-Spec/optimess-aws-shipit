import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Check, QrCode, ShieldCheck, AlertCircle } from 'lucide-react';

export default function QrModal({ booking, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!booking) return null;

  const handleCopy = () => {
    if (!booking.qr_token) return;
    navigator.clipboard.writeText(booking.qr_token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-sm glass-panel rounded-2xl p-6 shadow-2xl relative border border-slate-700/80">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Paid & Confirmed • Cryptographically Signed</span>
          </div>
          <h2 className="text-lg font-bold text-white">
            {booking.slot} Meal Pass
          </h2>
          <p className="text-xs text-slate-400">
            {booking.date} • {booking.student_name || booking.roll_no}
          </p>
        </div>

        {/* QR Code Canvas */}
        <div className="p-4 bg-white rounded-2xl flex items-center justify-center shadow-inner mx-auto w-fit mb-4">
          {booking.qr_token ? (
            <QRCodeSVG
              value={booking.qr_token}
              size={200}
              level="H"
              includeMargin={true}
            />
          ) : (
            <div className="w-48 h-48 flex items-center justify-center text-slate-400 text-xs">
              Generating QR...
            </div>
          )}
        </div>

        {/* Details & Copy Button */}
        <div className="space-y-3">
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs flex justify-between items-center">
            <span className="text-slate-400">Booking ID:</span>
            <span className="font-mono text-slate-200 font-medium">{booking.booking_id}</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs flex justify-between items-center">
            <span className="text-slate-400">Payment Status:</span>
            <span className="font-bold text-emerald-400">Pre-Paid (₹{booking.price})</span>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs flex justify-between items-center">
            <span className="text-slate-400">Plate Verification:</span>
            <span className="font-medium text-indigo-300">1 Single-Use Serving</span>
          </div>

          <button
            onClick={handleCopy}
            className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center justify-center gap-2 transition"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Token Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-400" />
                <span>Copy Signed Token (for Testing)</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-4 text-center">
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Present this QR at the RP Hall mess counter. Staff will scan to verify your pre-paid pass and release your plate. Single-use only.
          </p>
        </div>
      </div>
    </div>
  );
}
