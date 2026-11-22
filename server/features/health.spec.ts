import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { expect } from 'vitest';
import { startServer, type Running } from './support/server.js';

const feature = await loadFeature('server/features/health.feature');

describeFeature(feature, ({ Scenario, AfterAllScenarios }) => {
  let server: Running;
  let body: unknown;
  AfterAllScenarios(async () => server?.close());

  Scenario('A started server reports it is alive', ({ Given, When, Then }) => {
    Given('a started Clearplay server', async () => {
      server = await startServer();
    });
    When('I ask for its health', async () => {
      body = await (await fetch(`${server.url}/api/health`)).json();
    });
    Then('it answers ok', () => {
      expect(body).toEqual({ ok: true });
    });
  });
});
