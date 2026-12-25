import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ArtistStatus = 'ACTIVO' | 'INACTIVO';

export interface AdminArtistRow {
  id: number;
  nombre: string;
  pais: string;
  fotoUrl: string | null;
  estado: ArtistStatus;
  totalFuentes: number;
}

export interface AdminArtistPage { items: AdminArtistRow[]; page: number; size: number; totalElements: number; totalPages: number; }

export interface AdminArtist {
  artistaId: number;
  nombre: string;
  pais: string;
  biografia: string | null;
  fotoUrl: string | null;
  estado: ArtistStatus;
}

export interface ArtistForm {
  nombre: string;
  pais: string;
  biografia: string;
  /** Foto nueva ya recortada; null conserva la que haya. */
  foto: Blob | null;
  quitarFoto: boolean;
}

/** RF-10 · Gestión de artistas. */
@Injectable({ providedIn: 'root' })
export class AdminArtistsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/artistas`;

  list(q: string, page: number, size: number): Observable<AdminArtistPage> {
    const params = new HttpParams().set('q', q).set('page', page).set('size', size);
    return this.http.get<AdminArtistPage>(`${this.baseUrl}/listado`, { params });
  }

  get(id: number): Observable<AdminArtist> { return this.http.get<AdminArtist>(`${this.baseUrl}/${id}`); }

  /** Datos y foto viajan juntos: o se guarda todo o nada (RN-8). */
  save(id: number | null, form: ArtistForm): Observable<AdminArtist> {
    const data = new FormData();
    data.append('nombre', form.nombre);
    data.append('pais', form.pais);
    data.append('biografia', form.biografia);
    if (form.foto) data.append('foto', form.foto, form.foto.type === 'image/png' ? 'foto.png' : 'foto.jpg');
    else if (form.quitarFoto) data.append('quitarFoto', 'true');
    return id == null ? this.http.post<AdminArtist>(this.baseUrl, data) : this.http.put<AdminArtist>(`${this.baseUrl}/${id}`, data);
  }

  setStatus(id: number, estado: ArtistStatus): Observable<AdminArtist> {
    return this.http.patch<AdminArtist>(`${this.baseUrl}/${id}/estado`, { estado });
  }
}
