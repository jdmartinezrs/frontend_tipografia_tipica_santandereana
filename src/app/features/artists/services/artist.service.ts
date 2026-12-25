import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface ArtistProfile { id: number; nombre: string; pais: string | null; biografia: string | null; fotoUrl: string | null; }

/** RF-10 · Perfil público; las fuentes se piden al catálogo filtrando por artista. */
@Injectable({ providedIn: 'root' })
export class ArtistService {
  private readonly http = inject(HttpClient);

  getProfile(id: string): Observable<ArtistProfile> {
    return this.http.get<ArtistProfile>(`${environment.apiUrl}/catalogo/artistas/${encodeURIComponent(id)}`);
  }
}
