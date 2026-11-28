import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { startRunnerControlServer } from './controlServer';

describe('runner control server dependency compatibility', () => {
    let server: Awaited<ReturnType<typeof startRunnerControlServer>>;
    const stopSession = vi.fn(async () => 'already_gone' as const);
    const spawnSession = vi.fn(async () => ({
        type: 'success' as const,
        sessionId: 'local-test-session',
    }));

    beforeAll(async () => {
        server = await startRunnerControlServer({
            getChildren: () => [],
            stopSession,
            spawnSession,
            requestShutdown: vi.fn(),
            onHappySessionWebhook: vi.fn(),
        });
    });

    afterAll(async () => {
        await server.stop();
    });

    async function post(path: string, body: unknown) {
        return fetch(`http://127.0.0.1:${server.port}${path}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    }

    it('serializes an ordinary session list', async () => {
        const response = await post('/list', {});
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ children: [] });
    });

    it('validates and dispatches an ordinary stop request', async () => {
        const response = await post('/stop-session', { sessionId: 'local-test-session' });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ status: 'already_gone' });
        expect(stopSession).toHaveBeenCalledWith('local-test-session');
    });

    it('validates and serializes an ordinary spawn request without starting an agent', async () => {
        const response = await post('/spawn-session', { directory: '/tmp/hapi-local-test' });
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({
            success: true,
            sessionId: 'local-test-session',
            approvedNewDirectoryCreation: true,
        });
        expect(spawnSession).toHaveBeenCalledWith({ directory: '/tmp/hapi-local-test' });
    });
});
