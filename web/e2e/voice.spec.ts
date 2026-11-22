import { expect, test } from '@playwright/test';

// The Web Speech API needs a microphone and Google's servers, neither of which a test runner has:
// the browser's recognition is replaced by one that "hears" a phrase, the rest is the real app.
test('voice search searches for what was heard', async ({ page }) => {
  await page.addInitScript(() => {
    class Heard {
      lang = '';
      interimResults = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => this.onresult?.({ results: [[{ transcript: 'lofi girl' }]] }), 300);
      }
      abort() {}
    }
    Object.assign(window, { webkitSpeechRecognition: Heard, SpeechRecognition: Heard });
  });
  await page.goto('/');
  await page.getByTestId('voice-button').click();
  await expect(page.getByTestId('voice-dialog')).toContainText('Escuchando...');
  await expect(page).toHaveURL(/results\?search_query=lofi%20girl/);
});

test('a refused microphone is explained, not silent', async ({ page }) => {
  await page.addInitScript(() => {
    class Denied {
      onerror: ((e: unknown) => void) | null = null;
      start() {
        setTimeout(() => this.onerror?.({ error: 'not-allowed' }), 100);
      }
      abort() {}
    }
    Object.assign(window, { webkitSpeechRecognition: Denied, SpeechRecognition: Denied });
  });
  await page.goto('/');
  await page.getByTestId('voice-button').click();
  await expect(page.locator('.voice-status[data-reason="voice.denied"]')).toContainText('micrófono');
});

test('without the Web Speech API there is no microphone button', async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { webkitSpeechRecognition: undefined, SpeechRecognition: undefined });
  });
  await page.goto('/');
  await expect(page.getByPlaceholder('Buscar')).toBeVisible();
  await expect(page.getByTestId('voice-button')).toHaveCount(0);
});
