import type { DashboardData, Device, GameSnapshot, Player, SessionState, MatchConfig, MatchTemplate, HistoryChange, CorrectionPreview, CheckoutHints, MatchPermission } from './types';
import type { ProfileDetail, MergePreview, Equipment, AnalysisPackage, AnalysisFilters, HistoryPage, ScoringDetail } from './types';

export function trustedApkUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const match = /^https:\/\/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]+)\/view(?:\?usp=drivesdk)?$/.exec(value);
  return match && match[0] === value ? value : null;
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly details?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
  }
}
export interface PendingCommand { action: string; body: Record<string, unknown>; created_at: string }
export type WriteState = 'idle' | 'pending' | 'saved' | 'rejected' | 'unknown';
const pendingKey = 'dart-online.pending-command.pd15';
let csrfToken: string | null = null;
let inFlight = false;
let writeState: WriteState = 'idle';
let connection = {status:'Jeszcze nie sprawdzono API',lastConfirmed:0};
export function connectionObservation(){return {...connection};}

export function pendingCommand(): PendingCommand | null {
  try {
    const value = sessionStorage.getItem(pendingKey);
    if (value === null) return null;
    const parsed = JSON.parse(value) as PendingCommand;
    if (typeof parsed.action === 'string' && /^[a-z]+(?:-[a-z]+)*$/.test(parsed.action)
        && typeof parsed.body?.command_id === 'string'
        && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(parsed.body.command_id)
        && Number.isSafeInteger(parsed.body.expected_revision)) return parsed;
  } catch { /* Fail closed: never silently drop an unresolved write. */ }
  throw new ApiError(0, 'pending-storage-invalid', 'Nie można odczytać niezakończonej operacji. Zachowaj tę kartę i sprawdź historię meczu.');
}
export function currentWriteState(): WriteState {
  return pendingCommand() && !inFlight ? 'unknown' : writeState;
}
function announce(state: WriteState) {
  writeState = state;
  window.dispatchEvent(new Event('dart-write-state'));
}
function endpoint(action: string, query?: Record<string, string | number>): string {
  const url = new URL('./api/index.php', window.location.href);
  url.searchParams.set('action', action);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (key !== 'action') url.searchParams.set(key, String(value));
  });
  return url.toString();
}

// Validators live only as long as their exact, in-memory snapshot.
const validators = new WeakMap<GameSnapshot, string>();
type RequestOptions = {
  previous?: GameSnapshot;
  method?: 'GET' | 'POST'; body?: Record<string, unknown>;
  query?: Record<string, string | number>; signal?: AbortSignal;
};
let sessionFlight: Promise<SessionState> | null = null;
async function publicSession(): Promise<SessionState> {
  if (!sessionFlight) sessionFlight = sendRequest<SessionState>('public-session').then(remember).finally(() => { sessionFlight = null; });
  return sessionFlight;
}
async function request<T>(action: string, options: RequestOptions = {}): Promise<T> {
  if (options.method === 'POST' && action !== 'login' && !csrfToken) await publicSession();
  const usedToken = csrfToken;
  try { return await sendRequest<T>(action, options); }
  catch (error) {
    // CSRF is rejected before dispatch. Renew once and keep the exact command UUID/body.
    // Network/5xx results remain uncertain and always require an explicit retry.
    if (!(error instanceof ApiError) || !['invalid-csrf-token','authentication-required'].includes(error.code) || options.signal?.aborted) throw error;
    if (csrfToken === usedToken || !csrfToken) await publicSession();
    return sendRequest<T>(action, options);
  }
}
async function sendRequest<T>(action: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const requestCsrfToken = csrfToken;
  const headers = new Headers({ Accept: 'application/json' });
  headers.set('X-Dart-Formats', '1');
  headers.set('X-Dart-Operations', '2');
  headers.set('X-Dart-Client', 'public-web');
  if (method === 'POST') {
    headers.set('Content-Type', 'application/json');
    if (action !== 'login') {
      if (!csrfToken) throw new ApiError(403, 'missing-csrf-token', 'Nie można odnowić ochrony zapisu. Odśwież połączenie.');
      headers.set('X-CSRF-Token', csrfToken);
    }
  }
  const tag = options.previous && validators.get(options.previous);
  if (tag) headers.set('If-None-Match', tag);
  const controller = new AbortController();
  const cancel = () => controller.abort();
  options.signal?.addEventListener('abort', cancel, { once: true });
  if (options.signal?.aborted) cancel();
  const timeout = window.setTimeout(cancel, 8000);
  try {
    const response = await fetch(endpoint(action, options.query), {
      method, headers, credentials: 'same-origin', cache: 'no-store', redirect: 'error',
      signal: controller.signal,
      body: method === 'POST' ? JSON.stringify(options.body ?? {}) : undefined,
    });
    if (response.status === 304 && tag && options.previous && response.headers.get('etag') === tag) {
      connection = { status: 'API odpowiada', lastConfirmed: Date.now() };
      return options.previous as T;
    }
    let payload: unknown;
    try { payload = await response.json(); }
    catch { throw new ApiError(response.status, 'invalid-response', 'Nie udało się odczytać odpowiedzi serwera.'); }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !('ok' in payload) || typeof payload.ok !== 'boolean') {
      throw new ApiError(response.status, 'invalid-response', 'Serwer zwrócił nieprawidłową odpowiedź.');
    }
    if (!response.ok || payload.ok !== true) {
      if (response.status === 401 && csrfToken === requestCsrfToken) csrfToken = null;
      const error = 'error' in payload ? payload.error : null;
      if (!error || typeof error !== 'object' || !('code' in error) || typeof error.code !== 'string'
          || !('message' in error) || typeof error.message !== 'string') {
        throw new ApiError(response.status, 'invalid-response', 'Nie udało się potwierdzić wyniku operacji.');
      }
      const details = 'details' in error && error.details && typeof error.details === 'object'
        ? error.details as Record<string, unknown> : undefined;
      throw new ApiError(response.status, error.code, error.message, details);
    }
    if (!('data' in payload) || !payload.data || typeof payload.data !== 'object' || Array.isArray(payload.data)) {
      throw new ApiError(response.status, 'invalid-response', 'Brak danych w odpowiedzi serwera.');
    }
    if (action === 'game') {
      const snapshot = payload.data as GameSnapshot;
      if (snapshot.game?.id !== options.query?.id || !Number.isSafeInteger(snapshot.game.revision)
          || !Array.isArray(snapshot.players) || !Array.isArray(snapshot.visits) || !Array.isArray(snapshot.permissions)) {
        throw new ApiError(response.status, 'invalid-response', 'Nieprawidłowe dane meczu.');
      }
      const currentTag = response.headers.get('etag');
      if (currentTag) validators.set(snapshot, currentTag);
    }
    connection={status:'API odpowiada',lastConfirmed:Date.now()};
    return payload.data as T;
  } catch (error) {
    if (options.signal?.aborted) throw error;
    connection={...connection,status:error instanceof ApiError&&error.status>0?(error.status>=500?'Błąd serwera':'Serwer odrzucił żądanie — sprawdź komunikat'):'Brak odpowiedzi sieci'};
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, 'network-error', 'Brak odpowiedzi API. Ostatni wynik może być nieaktualny.');
  } finally {
    clearTimeout(timeout);
    options.signal?.removeEventListener('abort', cancel);
  }
}
function ambiguous(error: unknown): boolean {
  return !(error instanceof ApiError) || error.status === 0 || error.status === 408 || error.status === 429 || error.status >= 500 || error.code === 'invalid-response';
}
async function execute<T>(command: PendingCommand): Promise<T> {
  if (inFlight) throw new ApiError(409, 'write-pending', 'Poczekaj na zakończenie zapisu.');
  inFlight = true;
  announce('pending');
  try {
    const result = await request<T>(command.action, { method: 'POST', body: command.body });
    sessionStorage.removeItem(pendingKey);
    announce('saved');
    return result;
  } catch (error) {
    // Expired auth on a retry cannot establish whether the first attempt committed.
    if (ambiguous(error) || (error instanceof ApiError && [401, 403].includes(error.status))) {
      announce('unknown');
    } else {
      sessionStorage.removeItem(pendingKey);
      announce('rejected');
    }
    throw error;
  } finally { inFlight = false; window.dispatchEvent(new Event('dart-write-state')); }
}
async function mutate<T>(action: string, body: Record<string, unknown>, revision = 0): Promise<T> {
  if (pendingCommand() || inFlight) throw new ApiError(409, 'unresolved-command', 'Najpierw sprawdź poprzednią operację przyciskiem „Ponów ten sam zapis”.');
  const command = { action, body: { ...body, command_id: crypto.randomUUID(), expected_revision: revision }, created_at: new Date().toISOString() };
  // Persist before transmitting. Storage failure prevents an unsafe write.
  try { sessionStorage.setItem(pendingKey, JSON.stringify(command)); }
  catch { throw new ApiError(0, 'pending-storage-full', 'Nie można zapisać operacji w przeglądarce. Żądanie nie zostało wysłane.'); }
  return execute<T>(command);
}
export async function retryPending(): Promise<unknown> {
  const command = pendingCommand();
  return command ? execute(command) : null;
}
function remember(session: SessionState): SessionState { csrfToken = session.csrf_token; return session; }

export const api = {
  syncIndex(signal: AbortSignal): Promise<{profiles: string; games: {id:number;revision:number}[]}> {
    return request('sync-index',{signal});
  },
  capabilities():Promise<{version?:string;schema:number;rules_contract:string;operations:number;apk_url?:string}>{return request('sync-capabilities');},
  profiles(q = '', state = 'all'): Promise<{players:Player[]}> { return request('profiles',{query:{q,state}}); },
  profile(id: number, signal?: AbortSignal): Promise<ProfileDetail> { return request('profile', { query: { id }, signal }); },
  saveProfile(player:Player): Promise<Player> { return mutate('profile-save',{...player,player_id:player.id}); },
  archiveProfile(player:Player, archived:boolean): Promise<Player> { return mutate('profile-archive',{player_id:player.id,profile_revision:player.profile_revision,archived}); },
  mergePreview(source:number,target:number,reason:string): Promise<MergePreview> { return request('profile-merge-preview',{method:'POST',body:{source_id:source,target_id:target,reason}}); },
  mergeProfiles(source:number,target:number,reason:string,token:string): Promise<unknown> { return mutate('profile-merge',{source_id:source,target_id:target,reason,preview_token:token}); },
  equipment(playerId:number, gear:Partial<Equipment>): Promise<Equipment> { return mutate('equipment-save',{player_id:playerId,...gear,...(gear.id?{equipment_id:gear.id,equipment_revision:gear.revision}:{}),archived:!!gear.archived}); },
  metadata(gameId:number,revision:number,body:Record<string,unknown>): Promise<GameSnapshot> { return mutate('game-metadata',{game_id:gameId,...body},revision); },
  analysis(filters: AnalysisFilters, signal?: AbortSignal): Promise<AnalysisPackage> { return request('analysis', { query: filters, signal }); },
  matchAnalysis(id:number): Promise<AnalysisPackage> { return request('match-analysis',{query:{game_id:id}}); },
  history(filters: AnalysisFilters, cursor = '', signal?: AbortSignal): Promise<HistoryPage> { return request('history-search', { query: { ...filters, cursor }, signal }); },
  remaining(gameId: number, playerId: number, remaining: number, dartsUsed: number, doubleConfirmed: boolean, zeroConfirmed: boolean, revision: number, detail:ScoringDetail = {}): Promise<GameSnapshot> {
    return mutate('remaining-create', { game_id: gameId, player_id: playerId, remaining, darts_used: dartsUsed, double_confirmed: doubleConfirmed, zero_visit_confirmed: zeroConfirmed,...detail }, revision);
  },
  hints(gameId: number, preferred: string): Promise<CheckoutHints> { return request('checkout-hints', { query: { game_id: gameId, preferred_double: preferred } }); },
  historyPreview(gameId: number, change: HistoryChange, revision: number): Promise<CorrectionPreview> {
    return request('history-preview', { method: 'POST', body: { game_id: gameId, ...change, expected_revision: revision } });
  },
  historyApply(gameId: number, change: HistoryChange, previewToken: string, revision: number): Promise<GameSnapshot> {
    return mutate('history-apply', { game_id: gameId, ...change, preview_token: previewToken }, revision);
  },
  matchOperation(action: 'match-starter' | 'leg-bull' | 'game-pause' | 'game-resume' | 'game-adjudicate' | 'result-confirm' | 'result-reopen', gameId: number, revision: number, body: Record<string, unknown> = {}): Promise<GameSnapshot> {
    return mutate(action, { game_id: gameId, ...body }, revision);
  },
  rematch(gameId: number, revision: number, swapSides: boolean, method: MatchConfig['starters']['method'], player: number): Promise<GameSnapshot> {
    return mutate('game-rematch', { game_id: gameId, swap_sides: swapSides, starter_method: method, starter_player: player }, revision);
  },
  previewFormat(config: MatchConfig): Promise<{ description: string; legacy_compatible: boolean }> {
    return request('format-preview', { method: 'POST', body: { config } });
  },
  createConfiguredGame(player1Id: number, player2Id: number, config: MatchConfig): Promise<GameSnapshot> {
    return mutate('game-create', { player1_id: player1Id, player2_id: player2Id, config });
  },
  saveTemplate(name: string, config: MatchConfig, favorite: boolean, template?: MatchTemplate): Promise<{ templates: MatchTemplate[] }> {
    return mutate('template-save', { name, config, favorite, ...(template ? { template_id: template.id, template_revision: template.revision } : {}) });
  },
  deleteTemplate(template: MatchTemplate): Promise<{ templates: MatchTemplate[] }> {
    return mutate('template-delete', { template_id: template.id, template_revision: template.revision });
  },
  selectStarter(gameId: number, playerId: number, revision: number): Promise<GameSnapshot> {
    return mutate('starter-select', { game_id: gameId, player_id: playerId }, revision);
  },
  session: publicSession,
  async login(password: string): Promise<SessionState> { return remember(await request('login', { method: 'POST', body: { password } })); },
  async logout(): Promise<SessionState> { return remember(await request('logout', { method: 'POST' })); },
  dashboard(): Promise<DashboardData> { return request('dashboard'); },
  createPlayer(name: string,isGuest = false): Promise<Player> { return mutate('player-create', { name,is_guest:isGuest }); },
  deletePlayer(playerId: number): Promise<{ deleted: true; id: number; name: string }> { return mutate('player-delete', { player_id: playerId }); },
  createGame(player1Id: number, player2Id: number, legsToWin: number, startingScore: number): Promise<GameSnapshot> {
    return mutate('game-create', { player1_id: player1Id, player2_id: player2Id, legs_to_win: legsToWin, starting_score: startingScore });
  },
  game(gameId: number, signal?: AbortSignal, previous?: GameSnapshot): Promise<GameSnapshot> {
    return request('game', { query: { id: gameId }, signal, previous: previous?.game.id === gameId ? previous : undefined });
  },
  recordVisit(gameId: number, playerId: number, score: number, dartsUsed: number, doubleConfirmed: boolean, revision: number, detail:ScoringDetail = {}): Promise<GameSnapshot> {
    return mutate('visit-create', { game_id: gameId, player_id: playerId, score, darts_used: dartsUsed, double_confirmed: doubleConfirmed,...detail }, revision);
  },
  dart(gameId: number, playerId: number, field: string, revision: number, detail:ScoringDetail = {}): Promise<GameSnapshot> {
    return mutate('dart-create', { game_id: gameId, player_id: playerId, field,...detail }, revision);
  },
  correctDart(gameId: number, dartId: string, field: string, revision: number): Promise<GameSnapshot> {
    return mutate('dart-correct', { game_id: gameId, dart_id: dartId, field }, revision);
  },
  correctVisit(gameId: number, visitId: number, score: number, dartsUsed: number, doubleConfirmed: boolean, revision: number): Promise<GameSnapshot> {
    return mutate('visit-correct', { game_id: gameId, visit_id: visitId, score, darts_used: dartsUsed, double_confirmed: doubleConfirmed }, revision);
  },
  undoVisit(gameId: number, revision: number): Promise<GameSnapshot> { return mutate('visit-undo', { game_id: gameId }, revision); },
  deleteGame(gameId: number, revision: number): Promise<{ deleted: true; id: number }> { return mutate('game-delete', { game_id: gameId }, revision); },
  selectCamera(gameId: number, deviceId: string | null, revision: number): Promise<GameSnapshot> {
    return mutate('camera-select', { game_id: gameId, device_id: deviceId }, revision);
  },
  review(gameId: number, observationId: string, decision: 'accept' | 'reject', field: string, revision: number, detail:ScoringDetail = {}): Promise<GameSnapshot> {
    return mutate('observation-review', { game_id: gameId, observation_id: observationId, decision, ...(decision === 'accept' ? { field,...detail } : {}) }, revision);
  },
  devices(): Promise<{ devices: Device[] }> { return request('devices'); },
  pairCode(role: Device['role'], gameId: number | null, hours: number, permissions?: MatchPermission[], pairingSession?:string): Promise<{ code: string; expires_at: number; server_time:number; role: string; game_id: number | null }> {
    return mutate('device-code-create', { role, game_id: gameId, expires_hours: hours, ...(permissions ? { permissions } : {}),...(pairingSession?{pairing_session:pairingSession}:{}) });
  },
  revoke(deviceId: string): Promise<unknown> { return mutate('device-revoke', { device_id: deviceId }); },
};
export function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Wystąpił nieoczekiwany błąd.';
}

export async function downloadAnalysis(filters:AnalysisFilters,format:'json'|'csv',dataset = 'summary') {
  const response = await fetch(endpoint('analysis-export',{...filters,format,dataset}),{headers:{'X-Dart-Client':'public-web','X-Dart-Formats':'1','X-Dart-Operations':'2'},credentials:'same-origin',cache:'no-store',redirect:'error'});
  if (!response.ok) { const result=await response.json(); throw new ApiError(response.status,result.error?.code ?? 'export-error',result.error?.message ?? 'Eksport nie powiódł się.'); }
  const url=URL.createObjectURL(await response.blob()); const link=document.createElement('a'); link.href=url; link.download=`dart-lens-${dataset}.${format}`; document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
