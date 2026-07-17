import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { LogLevel, OpenIdConfiguration } from 'angular-auth-oidc-client';
import { Observable, of } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ConfigParams } from './models/config-params';

@Injectable({
  providedIn: 'root'
})
export class AuthConfigurationService {
  params$: Observable<ConfigParams>;
  params: ConfigParams;

  constructor(private http: HttpClient) {
    const url = `${environment.apiUrl}/auth-info`;
    this.params$ = this.http.get<ConfigParams>(url).pipe(shareReplay(1));
    this.params$.subscribe(val => this.params = val, err => console.error(err));
  }

  public getStsConfig(): Observable<OpenIdConfiguration> {
    return this.params$.pipe(
      map((customConfig) => ({
        authority: customConfig.issuer,
        redirectUrl: customConfig.redirectUri,
        clientId: customConfig.clientId,
        responseType: customConfig.responseType,
        scope: customConfig.scope,
        postLogoutRedirectUri: `${customConfig.redirectUri}/logoff`,
        startCheckSession: customConfig.start_checksession,
        silentRenew: false,
        silentRenewUrl: customConfig.silentRefreshRedirectUri,
        postLoginRoute: '',
        forbiddenRoute: '/forbidden',
        unauthorizedRoute: '/unauthorized',
        logLevel: LogLevel.Debug,
        maxIdTokenIatOffsetAllowedInSeconds: 10,
        historyCleanupOff: true,
        autoUserInfo: false,
      }))
    );
  }

  public LogOutOfCognito(): Observable<any> {
    window.location.href = `${this.params.cognitoDomain}/login?client_id=${this.params.clientId}&response_type=code&redirect_uri=${this.params.redirectUri}`;
    return of(undefined);
  }
}
