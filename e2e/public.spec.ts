import { test as base, expect, type Page } from '@playwright/test';
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { publicFixture } from '../backendtests/public-fixture.mjs';

// Each test uses a new local SQLite database and the real PHP API.
const test = base.extend<{ localUrl: string }>({
  localUrl: async ({}, use) => {
    const fixture = await publicFixture();
    try {
      for (const name of ['index.html', 'assets']) {
        cpSync(join(fixture.repo, 'dist', name), join(fixture.scratch, 'dart', name), { recursive: true });
      }
      await use(`http://127.0.0.1:${fixture.ports[0]}/dart/`);
    } finally {
      fixture.close();
    }
  },
});

test('public start and navigation without login', async ({ page, localUrl }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(localUrl);
  await expect(page.getByRole('heading', { name: 'Punkty startowe' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('home.png'), fullPage: true });
  const nav = page.getByRole('navigation', { name: 'Nawigacja aplikacji' });
  await nav.getByRole('button', { name: 'Mecze' }).click();
  await expect(page.getByRole('heading', { name: 'Aktywne mecze' })).toBeVisible();
  await expect(page.getByText('Brak meczów spełniających wybrane kryteria.')).toBeVisible();
  await nav.getByRole('button', { name: 'Gracze' }).click();
  await expect(page.getByText('Brak graczy w tym widoku.')).toBeVisible();
  await nav.getByRole('button', { name: 'Statystyki' }).click();
  await expect(page.getByText('Brak meczów dla tych filtrów.')).toBeVisible();
  await nav.getByRole('button', { name: 'Połączenia', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Połączenia', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('create profiles and start a game through the real API', async ({ page, localUrl },info) => {
  await page.goto(localUrl);
  const nav = page.getByRole('navigation', { name: 'Nawigacja aplikacji' });
  await nav.getByRole('button', { name: 'Gracze' }).click();
  for (const name of ['Alicja E2E', 'Bartosz E2E']) {
    await page.getByRole('button', { name: 'Dodaj gracza' }).click();
    await page.getByLabel('Nowy zawodnik', { exact: true }).fill(name);
    await page.getByRole('button', { name: 'Dodaj profil', exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Edytuj profil' }).click();
    await expect(page.getByLabel('Nazwa wyświetlana', { exact: true })).toHaveValue(name);
    await page.getByRole('button', { name: 'Anuluj', exact: true }).click();
  }
  await nav.getByRole('button', {name:'Start'}).click();
  await page.getByRole('button',{name:'301',exact:true}).click();
  await page.getByRole('button',{name:'Wybierz graczy'}).click();
  const response = page.waitForResponse(r => r.url().includes('action=game-create') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Rozpocznij mecz', exact: true }).click();
  const created = await response;
  expect(created.status()).toBe(200);
  const body = await created.json();
  expect(body.data.players.map((player: { name: string }) => player.name)).toEqual(['Alicja E2E', 'Bartosz E2E']);
  await expect(page.getByRole('region', { name: 'Wyniki obu zawodników' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Rozpocznij mecz', exact: true })).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(body.data.game.starting_score).toBe(301);
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:info.outputPath('match.png'),fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const keypad = page.locator('.numeric-pad');
  const input = page.getByRole('textbox', { name: 'Wynik wizyty' });
  await keypad.getByRole('button', { name: '6', exact: true }).press('Enter');
  await keypad.getByRole('button', { name: '0', exact: true }).press('Enter');
  await expect(input).toHaveValue('60');
  await page.getByRole('button', { name: 'Usuń ostatnią cyfrę' }).press('Enter');
  await expect(input).toHaveValue('6');
  await input.press('Escape');
  await page.getByRole('button',{name:'60',exact:true}).press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.getByText('241',{exact:true})).toBeVisible();
  for(const [score,left] of [[100,201],[117,124],[115,86]]){
    for(const digit of String(score)) await page.locator('.numeric-pad').getByRole('button',{name:digit,exact:true}).click();
    await expect(page.getByRole('textbox',{name:'Wynik wizyty'})).toHaveValue(String(score));
    await page.getByRole('button',{name:'Zatwierdź wynik'}).click();
    await expect(page.getByText(String(left),{exact:true})).toBeVisible();
  }
  await expect(page.locator('.pd-route')).toBeVisible();
  await expect(page.locator('.popular-scores button').first()).toHaveText('117');
  await page.screenshot({path:info.outputPath('finish.png'),fullPage:true});
  await page.getByRole('button',{name:'Tryb TV'}).click();
  await expect(page.getByRole('button',{name:'Zatwierdź wynik'})).toHaveCount(0);
  await page.getByRole('button',{name:'Wróć do gry'}).click();
  await page.getByRole('button',{name:'Powrót do menu'}).click();
  await nav.getByRole('button',{name:'Start'}).click();
  await expect(page.getByText('124',{exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath('start.png'),fullPage:true});
  await page.getByRole('button',{name:'Wznów mecz'}).click();
  await expect(page.getByText('124',{exact:true})).toBeVisible();
});

test('browser preferences survive a reload', async ({ page, localUrl }) => {
  await page.goto(localUrl);
  const settings = () => page.getByRole('button', { name: 'Ustawienia aplikacji' }).click();
  await settings();
  await expect(page.getByRole('link', { name: 'Pobierz aktualne APK z Dysku Google' }))
    .toHaveAttribute('href', /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_-]+\/view(?:\?usp=drivesdk)?$/);
  await page.getByRole('combobox', { name: 'Domyślne wpisywanie', exact: true }).selectOption('remaining');
  await page.reload();
  await settings();
  await expect(page.getByRole('combobox', { name: 'Domyślne wpisywanie', exact: true })).toHaveValue('remaining');
});

async function createMatch(page: Page, localUrl: string) {
  const request = page.request;
  const endpoint = (action: string) => localUrl + 'api/index.php?action=' + action;
  const session = await (await request.get(endpoint('public-session'))).json();
  const post = async (action: string, values: object) => {
    const response = await request.post(endpoint(action), {
      headers: { 'X-CSRF-Token': session.data.csrf_token, 'X-Dart-Client': 'public-web',
        'X-Dart-Formats': '1', 'X-Dart-Operations': '2' },
      data: { expected_revision: 0, ...values, command_id: crypto.randomUUID() },
    });
    expect(response.status()).toBe(200);
    return (await response.json()).data;
  };
  const first = await post('player-create', { name: 'Alicja' });
  const second = await post('player-create', { name: 'Bartosz' });
  const match = await post('game-create', { player1_id: first.id, player2_id: second.id, starting_score: 301, legs_to_win: 1 });
  return { match, first, second, post };
}

test('MISS completes a turn and leaves the score unchanged', async ({page,localUrl}, info)=>{
  const { match }=await createMatch(page,localUrl);
  await page.goto(localUrl+'#game='+match.game.id);
  const saved=page.waitForResponse(r=>r.url().includes('action=dart-create'));
  await page.getByRole('button',{name:'MISS',exact:true}).click();
  const after=(await (await saved).json()).data;
  expect(after.game.current_player_id).not.toBe(match.game.current_player_id);
  expect(after.visits.at(-1)).toMatchObject({is_complete:true,applied_score:0,darts_used:3});
  await expect(page.locator('.pd-last-visit')).toContainText('· 0');
  await page.getByRole('button',{name:'Statystyki'}).click();
  await expect(page.getByRole('heading',{name:'Porównanie zawodników'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('report.png'),fullPage:true});
  await page.getByRole('button',{name:'Wróć do meczu'}).click();
  await page.getByRole('button',{name:'Działania'}).click();
  await page.getByRole('button',{name:'Ustawienia aplikacji'}).click();
  await expect(page.getByRole('link',{name:/Pobierz aktualne/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({path:info.outputPath('settings.png'),fullPage:true});
  await page.getByRole('combobox',{name:'Domyślne wpisywanie'}).selectOption('remaining');
  await page.getByRole('button',{name:'Wróć do meczu'}).click();
  await expect(page.getByRole('textbox',{name:'Pozostało po wizycie'})).toBeVisible();
  await page.locator('.popular-scores').getByRole('button',{name:'241',exact:true}).click();
  await expect(page.locator('.pd-last-visit')).toContainText('· 60');
  await page.locator('.pd-last-visit').click();
  await expect(page.getByRole('heading',{name:'Historia i korekty',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Wszystkie działania'}).click();
  await page.getByRole('button',{name:'Ustawienia',exact:true}).click();
  await page.getByRole('combobox',{name:'Wpisywanie punktów'}).selectOption('darts');
  await page.getByRole('button',{name:'Wróć do meczu'}).click();
  await page.getByRole('button',{name:'S15',exact:true}).click();
  await expect(page.getByText(/Trwa częściowa wizyta/)).toBeVisible();
  const filled=page.waitForResponse(r=>r.url().includes('action=dart-create'));
  await page.getByRole('button',{name:/MISS · zakończ/}).click();
  const final=(await (await filled).json()).data;
  expect(final.visits.at(-1)).toMatchObject({is_complete:true,applied_score:15,darts_used:3});
});

test('stopping voice input discards a late result without changing the score', async ({ page, localUrl }) => {
  const { match } = await createMatch(page, localUrl);
  await page.addInitScript(() => {
    class MockRecognition {
      onresult?: (event: object) => void;
      start() {}
      stop() { this.onresult?.({ results: [[{ transcript: 'wynik 60' }]] }); }
    }
    Object.assign(window, { SpeechRecognition: MockRecognition });
  });
  const writes: string[] = [];
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().includes('action=visit-create')) writes.push(request.url());
  });
  await page.goto(localUrl + '#game=' + match.game.id);
  await page.getByRole('button', { name: 'Działania' }).click();
  await page.getByRole('button', { name: 'Ustawienia', exact: true }).click();
  await page.getByRole('button', { name: 'Komendy głosowe' }).click();
  await page.getByRole('button', { name: 'Zatrzymaj nasłuch' }).click();
  await page.getByRole('button', { name: 'Wróć do meczu' }).click();
  await expect(page.getByRole('textbox', { name: 'Wynik wizyty' })).toHaveValue('');
  expect(writes).toEqual([]);
});

test('unchanged, offline and resumed game requires a fresh read before scoring', async ({ page, localUrl }) => {
  const { match, first, post } = await createMatch(page, localUrl);
  const isGame = (url: string) => new URL(url).searchParams.get('action') === 'game';
  const unchanged = page.waitForResponse(r => isGame(r.url()) && r.status() === 304);
  await page.goto(localUrl + '#game=' + match.game.id);
  expect((await unchanged).request().headers()['if-none-match']).toBeTruthy();
  const input = page.getByRole('textbox', { name: 'Wynik wizyty' });
  await expect(input).toBeEnabled();
  await input.press('6');
  await input.press('0');
  await page.route(url => isGame(url.href), route => route.abort('internetdisconnected'));
  const refresh = () => page.evaluate(() => window.dispatchEvent(new Event('dart-refresh')));
  await refresh();
  await expect(input).toBeDisabled();
  await expect(page.getByText(/Brak połączenia — wynik/)).toBeVisible();
  await post('visit-create', { game_id: match.game.id, player_id: first.id, score: 100, darts_used: 3, double_confirmed: false });
  await page.unrouteAll();
  await refresh();
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue('');
  await expect(page.getByText('201', { exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Mecz zmienił się');
});

test('paging history leaves the statistics for the selected filters intact', async ({ page, localUrl }) => {
  let summaries = 0;
  let pages = 0;
  page.on('request', request => {
    if (new URL(request.url()).searchParams.get('action') === 'analysis') summaries++;
  });
  await page.route(url => url.searchParams.get('action') === 'history-search', async route => {
    const cursor = new URL(route.request().url()).searchParams.get('cursor');
    pages++;
    await route.fulfill({ json: { ok: true, data: { items: [], next_cursor: cursor ? null : 'test-page' } } });
  });
  await page.goto(localUrl);
  await page.getByRole('navigation').getByRole('button', { name: 'Mecze' }).click();
  await expect(page.getByText('Strona 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Następna strona' }).click();
  await expect(page.getByText('Strona 2', { exact: true })).toBeVisible();
  expect(pages).toBe(2);
  expect(summaries).toBe(1);
  await page.getByRole('button', { name: 'Odśwież od początku' }).click();
  await expect(page.getByText('Strona 1', { exact: true })).toBeVisible();
  await expect.poll(() => summaries).toBe(2);
});

test('dashboard pages show real results, history, profile filters and pairing', async ({ page, localUrl }, info) => {
  const { match, first, second, post } = await createMatch(page, localUrl);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const game = () => post('game-create', {
    player1_id: first.id, player2_id: second.id, starting_score: 301, legs_to_win: 1,
  });
  const capture = async (name: string) => {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath(name + '.png'), fullPage: true });
    const viewport = page.viewportSize()!;
    for (const width of [viewport.width, info.project.name === 'mobile' ? 320 : 820]) {
      await page.setViewportSize({ width, height: viewport.height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + ' ' + width).toBe(true);
    }
    await page.setViewportSize(viewport);
  };
  for (let i = 0; i < 6; i++) {
    const current = i ? await game() : match;
    const scores = i % 3 === 0 ? [180, 60, 121] : [100, 60, 80, 60, 121];
    for (const [revision, score] of scores.entries()) {
      await post('visit-create', {
        game_id: current.game.id, player_id: revision % 2 ? second.id : first.id, score,
        darts_used: 3, double_confirmed: score === 121, expected_revision: revision,
      });
    }
  }
  await post('game-pause', { game_id: (await game()).game.id });
  await game();
  await page.goto(localUrl);
  const nav = page.getByRole('navigation');
  await nav.getByRole('button', { name: 'Mecze' }).click();
  await expect(page.locator('.pd-card')).toHaveCount(2);
  await expect(page.locator('.pd-hold')).toHaveCount(1);
  await expect(page.locator('.pd-history tbody tr')).toHaveCount(6);
  await capture('games');
  await page.getByRole('button', { name: 'Filtry' }).click();
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('paused');
  await page.getByRole('button', { name: 'Zastosuj filtry' }).click();
  await expect(page.locator('.pd-history tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: /Raport #/ }).first().click();
  await page.getByRole('button', { name: 'Wróć z raportu' }).click();
  await nav.getByRole('button', { name: 'Gracze' }).click();
  await page.getByRole('button', { name: 'Alicja' }).click();
  await expect(page.locator('.pd-profile dd').first()).toHaveText('6');
  await page.getByRole('button',{name:'Edytuj profil'}).click();
  await page.getByLabel('Zdjęcie profilowe').setInputFiles('backendtests/fixtures/avatar.jpg');
  await expect(page.locator('.pd-photo img')).toBeVisible();
  await page.getByRole('button',{name:'Zapisz profil'}).click();
  await expect(page.locator('.pd-roster img')).toHaveCount(1);
  await expect(page.locator('.pd-profile h2 img')).toBeVisible();
  await capture('players');
  await page.getByRole('searchbox').fill('bart');
  await expect(page.locator('.pd-profile h2')).toHaveText('Bartosz');
  await page.getByRole('searchbox').clear();
  await page.getByRole('button', { name: 'Alicja' }).click();
  await page.getByRole('button', { name: 'Pełne statystyki' }).click();
  await expect(page.locator('.pd-plot button')).toHaveCount(6);
  await expect(page.locator('.pd-stats-numbers dd')).toHaveText(['112,88', '6 / 6', '121', '2']);
  await capture('stats');
  await expect(page.locator('.pd-plot button').first()).toHaveAttribute('aria-label', /150,50/);
  await page.locator('.pd-plot button').first().click();
  await expect(page.locator('.analysis-report h3').first()).toContainText('Alicja');
  await page.getByRole('button', { name: 'Wróć z raportu' }).click();
  await page.getByText('Eksportuj', { exact: true }).click();
  await expect(page.locator('.pd-export button')).toHaveCount(4);
  await page.getByText('Eksportuj', { exact: true }).click();
  await page.getByLabel('Zakres wykresu').selectOption('5');
  await expect(page.locator('.pd-plot button')).toHaveCount(5);
  await page.getByRole('button', { name: 'Porównaj graczy' }).click();
  await expect(page.locator('.pd-library .pd-table').first().locator('tbody tr')).toHaveCount(2);
  await expect(page.locator('.pd-duel .summary-comparison tbody tr')).toHaveCount(8);
  const pair = page.locator('.pd-pair select');
  await expect(pair).toHaveCount(2);
  expect(await pair.first().inputValue()).not.toBe(await pair.last().inputValue());
  await expect(page.locator('.pd-history img').first()).toBeAttached();
  await nav.getByRole('button', { name: 'Połączenia', exact: true }).click();
  await expect(page.getByText('Brak urządzeń z aktywnym dostępem.')).toBeVisible();
  await expect(page.getByLabel('Rola').locator('option')).toHaveCount(1);
  await capture('connections');
  await page.getByRole('button', { name: 'Wygeneruj PIN' }).click();
  const pin = page.locator('.pair-code strong');
  await expect(pin).toHaveText(/^\d{4}$/);
  const joined = await page.request.post(localUrl + 'api/index.php?action=device-join', {
    data: { code: await pin.innerText(), device_name: 'Telefon E2E', join_id: crypto.randomUUID() },
  });
  expect(joined.status()).toBe(200);
  await page.getByRole('button', { name: 'Odśwież listę' }).click();
  await expect(page.locator('.pd-devices')).toContainText('Telefon E2E');
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Cofnij dostęp' }).click();
  await expect(page.getByText('Brak urządzeń z aktywnym dostępem.')).toBeVisible();
  await page.getByRole('button', { name: 'Historia dostępu' }).click();
  await expect(page.locator('.pd-devices')).toContainText('Cofnięty');
  expect(errors).toEqual([]);
});

test('shared profiles appear without reloading the panel', async ({page,localUrl}) => {
  const {post}=await createMatch(page,localUrl);
  await page.goto(localUrl);
  const index=page.waitForResponse(r=>r.url().includes('sync-index') && r.ok());
  await page.getByRole('navigation').getByRole('button',{name:'Gracze'}).click();
  await expect(page.locator('.pd-roster')).toContainText('Alicja');
  await index;
  await post('player-create',{name:'Telefon'});
  await expect(page.locator('.pd-roster')).toContainText('Telefon',{timeout:12000});
});
