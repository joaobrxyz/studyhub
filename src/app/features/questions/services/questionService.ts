import { DOCUMENT, Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpUrlEncodingCodec, HttpHeaders } from '@angular/common/http'; // 1. Importe o Codec
import { Observable, of, retry } from 'rxjs';
import { PageableResponse, Questao } from '../../../core/models/Question'; 
import { ARQUIVO_DAS_PROVAS, Prova, ProvasDoSite, arquivoDaProva } from '../../../core/seo/questao-seo';
import { Auth } from '../../../core/services/auth';
import { environment } from '../../../../environments/environment.prod';

const API_URL = `${environment.apiUrl}/questoes`; 

class CustomHttpUrlEncodingCodec extends HttpUrlEncodingCodec {
  override encodeKey(k: string): string {
    return super.encodeKey(k);
  }
  override encodeValue(v: string): string {
    // Pega o encode padrão (que faz Física -> F%C3%ADsica)
    // Mas "libera" o '&' (que viraria %26)
    return super.encodeValue(v).replace(/%26/g, '&');
  }
}

@Injectable({
  providedIn: 'root'
})
export class QuestionService {

  private http = inject(HttpClient);
  private document = inject(DOCUMENT);
  private authService = inject(Auth);

  public cachedFilters: any = null;
  public cachedPage: number = 0;
  public cachedScroll: number = 0;
  public lastResponse: PageableResponse<Questao> | null = null;

  getQuestoes(filtros: any): Observable<PageableResponse<Questao>> {
    
    let params = new HttpParams()
      .set('page', filtros.page.toString())
      .set('size', filtros.size.toString());

    if (filtros.termo) {
      params = params.set('termo', filtros.termo);
    }
    

    if (filtros.disciplinas && filtros.disciplinas.length > 0) {
      filtros.disciplinas.forEach((disciplina: string) => {
        params = params.append('disciplina', disciplina); 
      });
    }

    if (filtros.instituicoes && filtros.instituicoes.length > 0) {
      filtros.instituicoes.forEach((instituicao: string) => {
        params = params.append('instituicao', instituicao); 
      });
    }

    if (filtros.anos && filtros.anos.length > 0) {
      filtros.anos.forEach((ano: string) => {
        params = params.append('ano', ano); 
      });
    }

    if (filtros.apenasErros) params = params.set('apenasErros', 'true');
    if (filtros.comResolucao) params = params.set('comResolucao', 'true');
    if (filtros.comVideo) params = params.set('comVideo', 'true');

    // Adiciona o loop para o array 'dificuldades'
    if (filtros.dificuldades && filtros.dificuldades.length > 0) {
      filtros.dificuldades.forEach((dificuldade: string) => {
        params = params.append('dificuldade', dificuldade); // Chave singular
      });
    }

    return this.http.get<PageableResponse<Questao>>(API_URL, { params, headers: this.getHeaders() });
  }

  getQuestaoById(id: string): Observable<Questao> {
    return this.http.get<Questao>(`${API_URL}/${id}`, { headers: this.getHeaders() });
  }

  /** Endereço novo, como "enem/2026/questao-30-prova-azul". */
  getQuestaoBySlug(slug: string): Observable<Questao> {
    return this.http.get<Questao>(`${API_URL}/${slug}`, { headers: this.getHeaders() });
  }

  /** Gabarito da prova inteira, gerado na publicação do site. */
  getProva(instituicao: string, ano: string): Observable<Prova> {
    return this.arquivo<Prova>(arquivoDaProva(instituicao, ano));
  }

  getProvas(): Observable<ProvasDoSite[]> {
    return this.arquivo<ProvasDoSite[]>(ARQUIVO_DAS_PROVAS);
  }

  /**
   * Quem chega pelo Google já recebe o arquivo dentro da página. Sem isso, uma falha na busca
   * trocaria a página pronta por "não encontrado", e o Google deixaria de mostrá-la.
   */
  private arquivo<T>(caminho: string): Observable<T> {
    const naPagina = this.document.getElementById('arquivo-da-pagina');
    if (naPagina?.dataset['caminho'] === caminho) return of(JSON.parse(naPagina.textContent!) as T);
    return this.http.get<T>(caminho).pipe(retry({ count: 2, delay: 1000 }));
  }

  buscarPorIds(ids: string[]): Observable<Questao[]> {
    
    let params = new HttpParams().set('ids', ids.join(','));

    return this.http.get<Questao[]>(`${API_URL}/lista`, { params, headers: this.getHeaders() });
  }

  /** Só para o administrador. Uma questão com o mesmo id é trocada, e não duplicada. */
  salvarQuestoes(questoes: Questao[]): Observable<void> {
    return this.http.post<void>(API_URL, questoes, { headers: this.getHeaders() });
  }

  // As rotas são públicas, mas a API só devolve a resolução para quem está logado e é Premium
  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    return token ? headers.set('Authorization', `Bearer ${token}`) : headers;
  }
}