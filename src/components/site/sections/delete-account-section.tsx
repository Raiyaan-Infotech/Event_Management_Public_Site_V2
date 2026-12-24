'use client';

/**
 * Delete an EventInvit account without the app and without signing in (2026-12-24). Google Play asks
 * for this page. The proof is a code sent to the account's own mobile or confirmed email; the server
 * answers the same whether or not an account exists, so the wording here must stay "if".
 */

import * as React from 'react';
import { CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import { confirmDeletion, requestDeletionCode, type DeletionAnswer, type DeletionTarget } from '@/lib/account-deletion-api';
import type { ThemeColors } from './preview-shared';
import { MobileNumberField, OtpInput, SUCCESS_COLOR, tintOf } from './auth-shared';
import { useWebsiteLanguage } from '../website-language-provider';

const DELETED = [
    'Your profile: name, mobile number, email, photo, date of birth and address',
    'Your answers to invitations, food choices and notes',
    'Your wishes, comments, likes and chats',
    'Contacts you saved by scanning a QR code',
    'Your notifications, devices, sign-ins and settings',
    'Photos and videos you uploaded',
];
const KEPT = [
    'Your name or number, if a host typed it into their own guest list. Only that host can remove it.',
    'Invoices of paid plans, for as long as tax and accounting law requires. Your email is removed from them.',
    'Messages sent with the contact form of this website. They are not linked to an account; write to us to have them removed.',
];

export function DeleteAccountSection({
    theme,
    onNavigate,
}: {
    theme: ThemeColors;
    onNavigate?: (href: string) => void;
}) {
    const { t } = useWebsiteLanguage();
    const primary = theme.primaryButton;

    const [step, setStep] = React.useState<'who' | 'code' | 'done'>('who');
    const [by, setBy] = React.useState<'mobile' | 'email'>('mobile');
    const [dialCode, setDialCode] = React.useState('+91');
    const [mobile, setMobile] = React.useState('');
    const [email, setEmail] = React.useState('');
    const [code, setCode] = React.useState('');
    const [secondCode, setSecondCode] = React.useState('');
    const [needsSecond, setNeedsSecond] = React.useState(false);
    const [bookings, setBookings] = React.useState(0);
    const [agreed, setAgreed] = React.useState(false);
    const [busy, setBusy] = React.useState(false);
    const [answer, setAnswer] = React.useState<DeletionAnswer | null>(null);
    const [resendIn, setResendIn] = React.useState(0);
    // Checked at once, before React has drawn the disabled button: two taps send one request.
    const running = React.useRef(false);

    React.useEffect(() => {
        if (resendIn <= 0) return;
        const id = window.setTimeout(() => setResendIn((s) => s - 1), 1000);
        return () => window.clearTimeout(id);
    }, [resendIn]);

    const target: DeletionTarget = by === 'email' ? { email: email.trim() } : { dial_code: dialCode, mobile };
    const shown = by === 'email' ? email.trim() : `${dialCode} ${mobile}`;
    const fail = (message: string) => setAnswer({ ok: false, message });

    const run = async (work: () => Promise<void>) => {
        if (running.current) return;
        running.current = true;
        setBusy(true);
        setAnswer(null);
        await work();
        running.current = false;
        setBusy(false);
    };

    const send = () => {
        if (by === 'email' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) : mobile.replace(/\D/g, '').length < 6) {
            fail(by === 'email' ? 'Please enter a valid email address.' : 'Please enter a valid mobile number.');
            return;
        }
        void run(async () => {
            const result = await requestDeletionCode(target);
            if (!result.ok) { setAnswer(result); return; }
            setCode('');
            setSecondCode('');
            setNeedsSecond(false);
            setBookings(0);
            setAgreed(false);
            setResendIn(result.resendIn || 60);
            setStep('code');
        });
    };

    const remove = () => run(async () => {
        const result = await confirmDeletion(target, {
            code,
            ...(needsSecond ? { two_factor_code: secondCode.trim() } : {}),
            ...(bookings ? { accept_booking_loss: true } : {}),
        });
        if (result.ok) { setStep('done'); return; }
        setAnswer(result);
        if (result.code === 'two_factor_needed') setNeedsSecond(true);
        else if (result.code === 'two_factor_wrong') setSecondCode('');
        else if (result.code === 'account_has_bookings') setBookings(result.bookings || 1);
        else if (result.code === 'deletion_code_wrong') setCode('');
    });

    const input = 'h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-[16px] outline-none transition placeholder:text-slate-400 focus:border-slate-300 focus:ring-2 sm:text-[13.5px]';
    const ring = { color: theme.primaryText, ['--tw-ring-color' as string]: tintOf(primary)(30) };
    const ready = code.length === 6 && agreed && (!needsSecond || secondCode.trim().length >= 6);

    const list = (title: string, items: string[]) => (
        <div>
            <h2 className="text-[17px] font-bold" style={{ color: theme.primaryText }}>{title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-[14px] leading-6" style={{ color: theme.secondaryText }}>
                {items.map((item) => <li key={item}>{item}</li>)}
            </ul>
        </div>
    );

    return (
        <section className="w-full bg-white py-12 sm:py-20">
            <div className="mx-auto grid w-full max-w-[1080px] items-start gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:px-8">
                <div className="min-w-0 space-y-8">
                    <div>
                        <h1 className="text-[28px] font-black leading-tight" style={{ color: theme.primaryText }}>
                            {t('delete_account.title', 'Delete your EventInvit account')}
                        </h1>
                        <p className="mt-3 text-[14px] leading-6" style={{ color: theme.secondaryText }}>
                            You can delete your account here, without the EventInvit app. It is permanent: a deleted account cannot be brought back.
                        </p>
                    </div>
                    <div>
                        <h2 className="text-[17px] font-bold" style={{ color: theme.primaryText }}>How to do it</h2>
                        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14px] leading-6" style={{ color: theme.secondaryText }}>
                            <li>On this page: enter the mobile number or email of your account, then the 6-digit code we send to it. The account is deleted at once.</li>
                            <li>Or in the EventInvit app: Settings, then Delete Account.</li>
                            <li>If you host events, first delete them in the client portal under Events, because your guests use them.</li>
                        </ol>
                    </div>
                    {list('What is deleted', DELETED)}
                    {list('What is kept', KEPT)}
                    <p className="text-[14px] leading-6" style={{ color: theme.secondaryText }}>
                        No longer have that mobile number or email?{' '}
                        <a
                            href="/contact"
                            onClick={(event) => { if (onNavigate) { event.preventDefault(); onNavigate('/contact'); } }}
                            className="font-semibold underline"
                            style={{ color: theme.primaryText }}
                        >
                            Contact us
                        </a>
                        .
                    </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    {step === 'done' ? (
                        <div role="status" className="text-center">
                            <CheckCircle2 className="mx-auto h-10 w-10" style={{ color: SUCCESS_COLOR }} aria-hidden="true" />
                            <h2 className="mt-4 text-[19px] font-black" style={{ color: theme.primaryText }}>Your account has been deleted</h2>
                            <p className="mt-2 text-[13.5px] leading-6" style={{ color: theme.secondaryText }}>
                                You are signed out on every device. You can use the same mobile number or email for a new account at any time.
                            </p>
                        </div>
                    ) : (
                        <form
                            noValidate
                            className="flex flex-col gap-4"
                            onSubmit={(event) => {
                                event.preventDefault();
                                if (step === 'who') send();
                                else if (ready) void remove();
                            }}
                        >
                            <h2 className="text-[19px] font-black" style={{ color: theme.primaryText }}>
                                {step === 'who' ? 'Which account?' : 'Enter the code'}
                            </h2>

                            {step === 'who' ? (
                                <>
                                    <div role="radiogroup" aria-label="Find my account by" className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                                        {(['mobile', 'email'] as const).map((way) => (
                                            <label
                                                key={way}
                                                className={`flex h-10 cursor-pointer items-center justify-center rounded-md text-[13px] font-semibold focus-within:ring-2 ${by === way ? 'bg-white shadow-sm' : 'text-slate-600'}`}
                                                style={by === way ? { color: theme.primaryText } : undefined}
                                            >
                                                <input type="radio" name="by" className="sr-only" checked={by === way} onChange={() => { setBy(way); setAnswer(null); }} />
                                                {way === 'mobile' ? 'Mobile number' : 'Email'}
                                            </label>
                                        ))}
                                    </div>
                                    {by === 'mobile' ? (
                                        <MobileNumberField
                                            id="delete-mobile"
                                            primary={primary}
                                            label="Mobile number of your account"
                                            value={mobile}
                                            onChange={(v) => { setMobile(v); setAnswer(null); }}
                                            dialCode={dialCode}
                                            onDialCodeChange={setDialCode}
                                        />
                                    ) : (
                                        <div>
                                            <label htmlFor="delete-email" className="mb-1.5 block text-[12.5px] font-bold text-slate-700">Email of your account</label>
                                            <input
                                                id="delete-email" type="email" autoComplete="email" spellCheck={false} placeholder="you@example.com"
                                                value={email} onChange={(e) => { setEmail(e.target.value); setAnswer(null); }}
                                                className={input} style={ring}
                                            />
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <p className="break-words text-[13px] leading-5" style={{ color: theme.secondaryText }}>
                                        If an EventInvit account uses {shown}, a 6-digit code is on its way. It works for 10 minutes.
                                    </p>
                                    <OtpInput primary={primary} value={code} onChange={(v) => { setCode(v); setAnswer(null); }} />
                                    <div className="flex items-center justify-between gap-3 text-[12.5px]">
                                        <button type="button" disabled={busy} onClick={() => { setStep('who'); setAnswer(null); }} className="min-h-8 font-semibold text-slate-600 hover:underline">
                                            {by === 'mobile' ? 'Change number' : 'Change email'}
                                        </button>
                                        <button
                                            type="button" disabled={busy || resendIn > 0} onClick={send}
                                            className="min-h-8 font-bold hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60"
                                            style={{ color: theme.primaryText }}
                                        >
                                            {resendIn > 0 ? `New code in ${resendIn}s` : 'Send a new code'}
                                        </button>
                                    </div>
                                    {needsSecond ? (
                                        <div>
                                            <label htmlFor="delete-second" className="mb-1.5 block text-[12.5px] font-bold text-slate-700">Two-step code or backup code</label>
                                            <input
                                                id="delete-second" autoComplete="one-time-code" spellCheck={false}
                                                value={secondCode} onChange={(e) => setSecondCode(e.target.value)}
                                                className={input} style={ring}
                                            />
                                        </div>
                                    ) : null}
                                    <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-5" style={{ color: theme.secondaryText }}>
                                        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-red-600" />
                                        <span>
                                            I understand that my account and data are deleted for good
                                            {bookings ? `, and that my ${bookings} booked ${bookings === 1 ? 'date is' : 'dates are'} cancelled` : ''}.
                                        </span>
                                    </label>
                                </>
                            )}

                            {answer ? (
                                <div role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[13px] font-medium leading-5 text-rose-700">
                                    {answer.message}
                                    {answer.events?.length ? (
                                        <ul className="mt-1 list-disc pl-5">
                                            {answer.events.slice(0, 5).map((event) => <li key={event.id} className="break-words">{event.name}</li>)}
                                        </ul>
                                    ) : null}
                                </div>
                            ) : null}

                            <button
                                type="submit"
                                disabled={busy || (step === 'code' && !ready)}
                                className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-[13.5px] font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${step === 'code' ? 'bg-red-600' : ''}`}
                                style={step === 'who' ? { backgroundColor: primary } : undefined}
                            >
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : step === 'code' ? <Trash2 className="h-4 w-4" aria-hidden="true" /> : null}
                                {step === 'who' ? (busy ? 'Sending...' : 'Send code') : busy ? 'Deleting...' : 'Delete my account'}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </section>
    );
}
