/** The public "delete my account" page: a code to the account's own mobile or email, then the deletion. */

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

export type DeletionTarget = { email: string } | { dial_code: string; mobile: string };

export interface DeletionAnswer {
    ok: boolean;
    message: string;
    /** What stands in the way: 'two_factor_needed', 'account_owns_events', 'account_has_bookings', ... */
    code?: string;
    resendIn?: number;
    events?: { id: number; name: string }[];
    bookings?: number;
}

async function post(path: string, payload: object, fallback: string): Promise<DeletionAnswer> {
    try {
        const response = await fetch(`${API_BASE}/public/account-deletion/${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const body = await response.json().catch(() => null);
        return {
            ok: response.ok && body?.success === true,
            message: body?.message || fallback,
            code: body?.code,
            resendIn: body?.data?.resend_in,
            events: body?.events,
            bookings: body?.bookings,
        };
    } catch {
        return { ok: false, message: 'Could not reach the server, so nothing was deleted. Please try again.' };
    }
}

export const requestDeletionCode = (target: DeletionTarget) =>
    post('code', target, 'We could not send the code. Please try again.');

export const confirmDeletion = (
    target: DeletionTarget,
    data: { code: string; two_factor_code?: string; accept_booking_loss?: boolean }
) => post('confirm', { ...target, ...data }, 'We could not delete the account. Please try again.');
