'use client';

/**
 * Forgot password (Jamal, 2026-12-03): email -> 6-digit code sent to the
 * registered email -> new password -> done. Every step is checked by the server
 * (`/public/website-clients/password/*`); a wrong, expired or used code shows
 * the server's own message under the form.
 */

import * as React from 'react';
import { toast } from 'sonner';
import { Mail, Lock, Eye, EyeOff, ArrowLeft, KeyRound, CheckCircle2, Loader2 } from 'lucide-react';
import { requestPasswordReset, verifyPasswordResetCode, resetPassword } from '@/lib/auth-api';
import type { ThemeColors } from './preview-shared';
import { tintOf, OtpInput, PasswordRules, PASSWORD_RULES, SUCCESS_COLOR } from './auth-shared';
import { useWebsiteLanguage } from '../website-language-provider';

type Step = 'email' | 'code' | 'password' | 'done';

export function ForgotPasswordSection({
    theme,
    onNavigate,
}: {
    theme: ThemeColors;
    companyName?: string;
    onNavigate?: (href: string) => void;
}) {
    const { t } = useWebsiteLanguage();
    const primary = theme.primaryButton;
    const tint = tintOf(primary);

    const [step, setStep] = React.useState<Step>('email');
    const [email, setEmail] = React.useState('');
    const [otp, setOtp] = React.useState('');
    const [password, setPassword] = React.useState('');
    const [confirm, setConfirm] = React.useState('');
    const [showPassword, setShowPassword] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    const [resendIn, setResendIn] = React.useState(0);
    // 'set' = a Google account with no password yet: the same steps, worded "Set your password" (2026-12-15).
    const [mode, setMode] = React.useState<'set' | 'reset'>('reset');
    const setting = mode === 'set';

    // Resend countdown.
    React.useEffect(() => {
        if (resendIn <= 0) return;
        const id = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
        return () => window.clearTimeout(id);
    }, [resendIn]);

    const go = (href: string) => (event: React.MouseEvent) => {
        event.preventDefault();
        onNavigate?.(href);
    };

    const sendCode = async () => {
        if (busy) return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setError('Please enter a valid email address.');
            return;
        }
        setBusy(true);
        setError('');
        const result = await requestPasswordReset(email.trim());
        setBusy(false);
        if (!result.ok) {
            setError(result.message);
            return;
        }
        toast.success(result.message);
        setMode(result.mode === 'set' ? 'set' : 'reset');
        setOtp('');
        setResendIn(result.resendIn || 60);
        setStep('code');
    };

    const checkCode = async () => {
        if (busy) return;
        if (!/^\d{6}$/.test(otp)) {
            setError('Please enter the 6-digit code.');
            return;
        }
        setBusy(true);
        setError('');
        const result = await verifyPasswordResetCode(email.trim(), otp);
        setBusy(false);
        if (!result.ok) {
            setError(result.message);
            setOtp('');
            return;
        }
        setStep('password');
    };

    const passwordOk = PASSWORD_RULES.every((rule) => rule.test(password));
    const saveNewPassword = async () => {
        if (busy) return;
        if (!passwordOk) {
            setError('Please choose a password that meets all three rules.');
            return;
        }
        if (password !== confirm) {
            setError('The two passwords do not match.');
            return;
        }
        setBusy(true);
        setError('');
        const result = await resetPassword(email.trim(), otp, password, confirm);
        setBusy(false);
        if (!result.ok) {
            setError(result.message);
            // Code expired / used up meanwhile: back to the code step for a new one.
            if (/code/i.test(result.message)) {
                setOtp('');
                setStep('code');
            }
            return;
        }
        setPassword('');
        setConfirm('');
        setStep('done');
    };

    const onSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        if (step === 'email') void sendCode();
        else if (step === 'code') void checkCode();
        else if (step === 'password') void saveNewPassword();
    };

    const inputClass =
        'h-11 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-10 text-[16px] sm:text-[13.5px] outline-none transition placeholder:text-slate-400 focus:border-slate-300 focus:ring-2';
    const inputStyle = { color: theme.primaryText, ['--tw-ring-color' as string]: tint(30) };
    const label = (htmlFor: string, text: string) => (
        <label htmlFor={htmlFor} className="mb-1.5 block text-[12.5px] font-bold" style={{ color: theme.primaryText }}>
            {text} <span className="text-rose-500">*</span>
        </label>
    );

    const TITLES: Record<Step, [string, string]> = {
        email: [t('forgot.title', 'Forgot your password?'), t('forgot.subtitle', 'Enter the email you registered with. We will send you a 6-digit code.')],
        code: [t('forgot.code_title', 'Enter the code'), `${t('forgot.code_subtitle', 'We sent a 6-digit code to')} ${email.trim()}`],
        password: setting
            ? [t('forgot.set_title', 'Set your password'), t('forgot.set_subtitle', 'Your account signs in with Google. Choose a password so you can also log in with your email. Use at least 8 characters with a number and an uppercase letter.')]
            : [t('forgot.password_title', 'Choose a new password'), t('forgot.password_subtitle', 'Use at least 8 characters with a number and an uppercase letter.')],
        done: setting
            ? [t('forgot.set_done_title', 'Password set'), t('forgot.set_done_subtitle', 'You can now log in with Google or with your email and password.')]
            : [t('forgot.done_title', 'Password changed'), t('forgot.done_subtitle', 'You can now log in with your new password.')],
    };
    const BUTTONS: Record<Exclude<Step, 'done'>, [string, string]> = {
        email: [t('forgot.send_code', 'Send Code'), t('forgot.sending', 'Sending...')],
        code: [t('forgot.verify', 'Verify Code'), t('forgot.verifying', 'Verifying...')],
        password: setting
            ? [t('forgot.set_save', 'Set Password'), t('forgot.saving', 'Saving...')]
            : [t('forgot.save', 'Change Password'), t('forgot.saving', 'Saving...')],
    };

    return (
        <section className="w-full bg-white py-16 sm:py-20">
            <div className="mx-auto flex w-full max-w-[1280px] justify-center px-4 sm:px-6 lg:px-8">
                <div className="w-full min-w-0 max-w-[420px] rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div
                        className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
                        style={{ backgroundColor: step === 'done' ? '#DCFCE7' : tint(12), color: step === 'done' ? SUCCESS_COLOR : primary }}
                    >
                        {step === 'done' ? <CheckCircle2 className="h-6 w-6" /> : <KeyRound className="h-6 w-6" />}
                    </div>
                    <h2 className="break-words text-center text-[21px] font-black tracking-tight" style={{ color: theme.primaryText }}>
                        {TITLES[step][0]}
                    </h2>
                    <p className="mt-1.5 break-words text-center text-[12.5px]" style={{ color: theme.secondaryText }}>
                        {TITLES[step][1]}
                    </p>

                    {step === 'done' ? (
                        <a
                            href="/login"
                            onClick={go('/login')}
                            className="mt-6 flex h-11 w-full items-center justify-center rounded-lg text-[13.5px] font-bold text-white shadow-sm transition hover:opacity-90"
                            style={{ backgroundColor: primary }}
                        >
                            {t('forgot.back_to_login', 'Back to Log in')}
                        </a>
                    ) : (
                        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
                            {step === 'email' && (
                                <div>
                                    {label('forgot-email', t('forgot.email_label', 'Email Address'))}
                                    <div className="relative">
                                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                        <input
                                            id="forgot-email"
                                            type="email"
                                            spellCheck={false}
                                            autoComplete="email"
                                            value={email}
                                            onChange={(e) => { setEmail(e.target.value); setError(''); }}
                                            placeholder={t('forgot.email_placeholder', 'Enter your registered email')}
                                            className={inputClass}
                                            style={inputStyle}
                                            autoFocus
                                        />
                                    </div>
                                </div>
                            )}

                            {step === 'code' && (
                                <div className="rounded-lg border border-slate-200 p-3">
                                    <OtpInput primary={primary} value={otp} onChange={(v) => { setOtp(v); setError(''); }} />
                                    <div className="mt-3 flex items-center justify-between text-[12px]">
                                        <button
                                            type="button"
                                            onClick={() => { setStep('email'); setError(''); setOtp(''); }}
                                            className="font-semibold text-slate-500 hover:underline"
                                        >
                                            {t('forgot.change_email', 'Change email')}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => void sendCode()}
                                            disabled={busy || resendIn > 0}
                                            className="font-bold hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
                                            style={{ color: primary }}
                                        >
                                            {resendIn > 0
                                                ? `${t('forgot.resend_in', 'Resend code in')} ${resendIn}s`
                                                : t('forgot.resend', 'Resend code')}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {step === 'password' && (
                                <>
                                    <div>
                                        {label('forgot-password', setting ? t('forgot.set_password', 'Password') : t('forgot.new_password', 'New Password'))}
                                        <div className="relative">
                                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <input
                                                id="forgot-password"
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="new-password"
                                                value={password}
                                                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                                                placeholder={t('forgot.new_password_placeholder', 'Enter a new password')}
                                                className={inputClass}
                                                style={inputStyle}
                                                autoFocus
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((v) => !v)}
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                            >
                                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                        <div className="mt-2">
                                            <PasswordRules password={password} />
                                        </div>
                                    </div>
                                    <div>
                                        {label('forgot-confirm', setting ? t('forgot.set_confirm', 'Confirm Password') : t('forgot.confirm_password', 'Confirm New Password'))}
                                        <div className="relative">
                                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                            <input
                                                id="forgot-confirm"
                                                type={showPassword ? 'text' : 'password'}
                                                autoComplete="new-password"
                                                value={confirm}
                                                onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                                                placeholder={t('forgot.confirm_placeholder', 'Type the new password again')}
                                                className={inputClass}
                                                style={inputStyle}
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            {error && (
                                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-center text-[12.5px] font-semibold text-rose-600">
                                    {error}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={
                                    busy ||
                                    (step === 'code' && otp.length < 6) ||
                                    (step === 'password' && (!passwordOk || !confirm))
                                }
                                className="flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[13.5px] font-bold text-white shadow-sm transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                                style={{ backgroundColor: primary }}
                            >
                                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                                {busy ? BUTTONS[step][1] : BUTTONS[step][0]}
                            </button>
                        </form>
                    )}

                    {step !== 'done' && (
                        <a
                            href="/login"
                            onClick={go('/login')}
                            className="mt-5 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold hover:underline"
                            style={{ color: theme.secondaryText }}
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            {t('forgot.back_to_login', 'Back to Log in')}
                        </a>
                    )}
                </div>
            </div>
        </section>
    );
}
