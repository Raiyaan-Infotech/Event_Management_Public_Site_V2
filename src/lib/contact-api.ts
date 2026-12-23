/**
 * The website's contact form (2026-12-23). Runs in the browser, like auth-api.ts: the base
 * URL is inlined at build time.
 */
const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

export interface ContactPayload {
    name: string;
    email: string;
    phone: string;
    category_id: string | null;
    message: string;
    /** Bot trap, empty for people. */
    website: string;
}

/**
 * The server works out which company the message is for from this page's own address.
 * Only on a developer's machine, where every site is "localhost", is the site named here
 * (the server ignores it everywhere else).
 */
export async function sendContactMessage(payload: ContactPayload, siteSlug?: string): Promise<{ ok: boolean; message: string }> {
    const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    try {
        const response = await fetch(`${API_BASE}/public/contact`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(local ? { ...payload, dev_site: siteSlug } : payload),
        });
        // A proxy or a dead backend can answer HTML, so parsing is guarded.
        const body = await response.json().catch(() => null);
        if (response.ok && body?.success) return { ok: true, message: body.message };
        return { ok: false, message: body?.message || 'Your message could not be sent. Please try again.' };
    } catch {
        return { ok: false, message: 'Your message was not sent: the server could not be reached. Please try again.' };
    }
}
