'use client';

/**
 * The two-step code of a sign-in: after the password, a mobile code or Google. The first proof was
 * right, but NO session exists until this one is too. Used by the login card and by the signup page
 * (a Google sign-in started there).
 *
 * There is no "resend": the code is already on the visitor's phone, in the authenticator app.
 */

import * as React from 'react';
import { toast } from 'sonner';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { verifyTwoFactorLogin, type TwoFactorResult } from '@/lib/auth-api';
import type { ThemeColors } from './preview-shared';
import { OtpInput, tintOf } from './auth-shared';

export function TwoFactorStep({
    theme, challengeToken, onBack, onDone,
}: {
    theme: ThemeColors;
    challengeToken: string;
    onBack: () => void;
    /** Signed in: the session cookie is set. */
    onDone: (result: TwoFactorResult) => void;
}) {
    const primary = theme.primaryButton;
    const [code, setCode] = React.useState('');
    const [useBackup, setUseBackup] = React.useState(false);
    // Opt-in: a 30-day exemption from the code should be something somebody chose.
    const [trustDevice, setTrustDevice] = React.useState(false);
    const [verifying, setVerifying] = React.useState(false);
    const [error, setError] = React.useState('');

    const change = (value: string) => {
        setCode(value);
        setError('');
    };

    // A backup code is 12 letters and digits, shown as XXXX-XXXX-XXXX.
    const complete = useBackup ? code.replace(/[^a-z0-9]/gi, '').length === 12 : code.length === 6;

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (verifying || !complete) return;
        setVerifying(true);
        const result = await verifyTwoFactorLogin({ challengeToken, code: code.trim(), trustDevice });
        setVerifying(false);
        if (!result.ok) {
            setError(result.message);
            toast.error(result.message);
            if (!useBackup) setCode('');
            return;
        }
        onDone(result);
    };

    return (
        <>
            <button
                type="button"
                onClick={onBack}
                className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-[12px] font-semibold hover:underline"
                style={{ color: theme.secondaryText }}
            >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back
            </button>

            <div className="flex flex-col items-center text-center">
                <span
                    className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
                    style={{ backgroundColor: tintOf(primary)(14) }}
                >
                    <ShieldCheck className="h-6 w-6" style={{ color: primary }} aria-hidden="true" />
                </span>
                <h2 className="break-words text-[21px] font-black tracking-tight" style={{ color: theme.primaryText }}>
                    Enter your verification code
                </h2>
                <p className="mt-1.5 max-w-[320px] break-words text-[12.5px]" style={{ color: theme.secondaryText }}>
                    {useBackup
                        ? 'Enter one of the backup codes you saved when you turned on two-step verification.'
                        : 'Open your authenticator app and enter the 6-digit code.'}
                </p>
            </div>

            <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
                {useBackup ? (
                    <input
                        type="text"
                        value={code}
                        onChange={(event) => change(event.target.value.slice(0, 20))}
                        aria-label="Backup code"
                        aria-invalid={Boolean(error)}
                        placeholder="XXXX-XXXX-XXXX"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        className="mx-auto h-11 w-full max-w-[320px] rounded-lg border border-slate-200 bg-white px-3 text-center font-mono text-[16px] uppercase tracking-wider outline-none transition placeholder:text-slate-400 focus:ring-2"
                        style={{ color: theme.primaryText, ['--tw-ring-color' as string]: tintOf(primary)(30) }}
                    />
                ) : (
                    <OtpInput primary={primary} value={code} onChange={change} />
                )}

                {error ? <p role="alert" className="text-center text-[12px] font-medium text-rose-600">{error}</p> : null}

                <button
                    type="button"
                    onClick={() => { setUseBackup((previous) => !previous); change(''); }}
                    className="mx-auto min-h-11 text-[12px] font-semibold hover:underline"
                    style={{ color: primary }}
                >
                    {useBackup ? 'Use the authenticator app' : 'Use a backup code'}
                </button>

                <label className="mx-auto flex max-w-[320px] items-start gap-2.5 text-left">
                    <input
                        type="checkbox"
                        checked={trustDevice}
                        onChange={(event) => setTrustDevice(event.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300"
                        style={{ accentColor: primary }}
                    />
                    <span className="text-[12px]" style={{ color: theme.secondaryText }}>
                        <span className="font-semibold" style={{ color: theme.primaryText }}>
                            Trust this device for 30 days.
                        </span>{' '}
                        This browser will not ask for a code again until then.
                    </span>
                </label>

                <button
                    type="submit"
                    disabled={verifying || !complete}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[13.5px] font-bold text-white shadow-sm transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
                    style={{ backgroundColor: primary }}
                >
                    {verifying ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : (
                        <KeyRound className="h-4 w-4" aria-hidden="true" />
                    )}
                    {verifying ? 'Verifying…' : 'Verify & Continue'}
                </button>
            </form>
        </>
    );
}
