import {inject, Injectable} from '@angular/core';
import {Dto} from '../../Models/dto';
import { HttpClient } from '@angular/common/http';
import {Observable} from 'rxjs';

@Injectable({
  providedIn: 'root',
})
// This service should be the only service to make https requests directly
export class BackendControllerService {
  private url:string = 'http://localhost:8080/';
  private http: HttpClient = inject(HttpClient);

  post(dto: Dto, destination:string): Observable<Dto>{
    return this.http.post<Dto>(this.url + destination, dto);
  }

  put(dto: Dto, destination:string): Observable<Dto>{
    return this.http.put<Dto>(this.url + destination, dto);
  }

  get(destination:string): Observable<Dto>{
    return this.http.get<Dto>(this.url + destination);
  }
}