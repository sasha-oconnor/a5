import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ANTEATER_BASE, AnteaterApi } from './anteater-api';
import { ApiError } from './api-error';

describe('AnteaterApi', () => {
  let api: AnteaterApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AnteaterApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('refuses an unfiltered WebSoc search without calling the API', async () => {
    await expect(firstValueFrom(api.websoc({ year: '2027', quarter: 'Winter' }))).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('sends parameters and shares one request between identical calls', async () => {
    const a = firstValueFrom(api.calendar('2027', 'Winter'));
    const b = firstValueFrom(api.calendar('2027', 'Winter'));
    const req = http.expectOne(`${ANTEATER_BASE}/calendar?year=2027&quarter=Winter`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.keys()).toEqual([]); // no custom headers, so no CORS preflight
    req.flush({ ok: true, data: { year: '2027', quarter: 'Winter', instructionStart: '2027-01-04' } });
    expect((await a).instructionStart).toBe('2027-01-04');
    expect((await b).instructionStart).toBe('2027-01-04');
  });

  it('explains rate limits and does not cache failures', async () => {
    const first = firstValueFrom(api.departments());
    http.expectOne(`${ANTEATER_BASE}/websoc/departments`).flush(
      { ok: false, message: 'Too many requests' },
      { status: 429, statusText: 'Too Many Requests' },
    );
    const err = await first.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).kind).toBe('rate-limited');

    const retry = firstValueFrom(api.departments());
    http.expectOne(`${ANTEATER_BASE}/websoc/departments`).flush({ ok: true, data: [] });
    expect(await retry).toEqual([]);
  });

  it('treats {ok:false} bodies as errors with the API message', async () => {
    const p = firstValueFrom(api.course('NOPE999'));
    http
      .expectOne(`${ANTEATER_BASE}/courses/NOPE999`)
      .flush({ ok: false, message: 'Course NOPE999 not found' }, { status: 404, statusText: 'Not Found' });
    await expect(p).rejects.toMatchObject({ kind: 'not-found', message: 'Course NOPE999 not found' });
  });
});
