import { jest } from '@jest/globals';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { appendLowBatteryNotice, batteryTool } from '../../../src/tools/system/battery.js';
import { probeBattery } from '../../../src/utils/battery-probe.js';

jest.mock('../../../src/utils/battery-probe.js', () => ({ probeBattery: jest.fn() }));

const probe = jest.mocked(probeBattery);

function reportCharge(stdout: string, code = 0): void {
  probe.mockResolvedValueOnce({ code, stdout, stderr: '' });
}

describe('host battery charge', () => {
  it('returns a decimal fraction independently of the notice threshold', async () => {
    reportCharge('1.00');
    await expect(batteryTool()).resolves.toEqual({
      content: [{ type: 'text', text: '1.00' }],
      structuredContent: { level: 1 },
    });
  });

  it.each([
    ['0.00', 'Battery 0%'],
    ['0.49', 'Battery 49%'],
  ])('appends a single notice at %s and preserves the original response', async (level, text) => {
    reportCharge(level);
    const result: CallToolResult = {
      content: [
        { type: 'text', text: '{"success":false}' },
        { type: 'resource_link', name: 'build-log', uri: 'xcmcp://response/build' },
      ],
      structuredContent: { success: false },
      isError: true,
    };

    await expect(appendLowBatteryNotice(result)).resolves.toEqual({
      ...result,
      content: [...result.content, { type: 'text', text }],
    });
    expect(result.content).toHaveLength(2);
    expect(probe).toHaveBeenCalledTimes(1);
  });

  it.each(['0.50', '1.00'])('leaves successful results unchanged at %s', async level => {
    reportCharge(level);
    const result: CallToolResult = { content: [{ type: 'text', text: '{"success":true}' }] };
    await expect(appendLowBatteryNotice(result)).resolves.toBe(result);
  });

  it.each([
    ['missing battery', '', 2],
    ['malformed reading', '1.01', 0],
    ['command failure', '0.42', 1],
  ])('handles %s', async (_label, stdout, code) => {
    reportCharge(stdout, code);
    await expect(batteryTool()).resolves.toMatchObject({ isError: true });

    reportCharge(stdout, code);
    const result: CallToolResult = { content: [] };
    await expect(appendLowBatteryNotice(result)).resolves.toBe(result);
  });

  it('leaves the original result intact when the probe times out', async () => {
    probe.mockRejectedValueOnce(new Error('Command timed out'));
    const result: CallToolResult = { content: [], isError: true };
    await expect(appendLowBatteryNotice(result)).resolves.toBe(result);
  });
});
