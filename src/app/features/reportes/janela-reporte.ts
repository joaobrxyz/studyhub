import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import Swal from 'sweetalert2';
import { MOTIVOS, Motivo, ReporteService } from './reporte-service';

const CAMPOS = `
  <div class="text-start">
    ${Object.entries(MOTIVOS).map(([valor, texto]) => `
      <div class="d-flex align-items-center gap-2 py-1">
        <input class="form-check-input m-0" type="radio" name="motivo-reporte" id="motivo-${valor}" value="${valor}">
        <label class="form-check-label" for="motivo-${valor}">${texto}</label>
      </div>`).join('')}
    <label class="form-label mt-3" for="detalhe-reporte">Quer explicar? (opcional)</label>
    <textarea class="form-control" id="detalhe-reporte" rows="3" maxlength="500"
              placeholder="Ex.: a resposta certa seria a letra C"></textarea>
  </div>`;

/** Janela para avisar de um erro em uma questão. */
@Injectable({ providedIn: 'root' })
export class JanelaReporte {
  private reportes = inject(ReporteService);

  async abrir(questaoId: string): Promise<void> {
    const r = await Swal.fire({
      title: 'O que está errado?',
      html: CAMPOS,
      showCancelButton: true,
      confirmButtonText: 'Enviar aviso',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#0d6efd',
      reverseButtons: true,
      focusConfirm: false,
      showLoaderOnConfirm: true,
      didOpen: (janela) => janela.addEventListener('input', () => Swal.resetValidationMessage()),
      preConfirm: async () => {
        const janela = Swal.getPopup()!;
        const motivo = janela.querySelector<HTMLInputElement>('input[name="motivo-reporte"]:checked')?.value as Motivo | undefined;
        const detalhe = janela.querySelector('textarea')!.value.trim();
        if (!motivo) return this.avisar('Escolha uma das opções.');
        if (motivo === 'OUTRO' && !detalhe) return this.avisar('Conte qual é o problema.');
        try {
          await firstValueFrom(this.reportes.enviar(questaoId, motivo, detalhe), { defaultValue: undefined });
          return true;
        } catch {
          return this.avisar('Não foi possível enviar. Tente de novo.');
        }
      }
    });
    if (r.isConfirmed) Swal.fire('Aviso enviado', 'Obrigado! Vamos conferir a questão.', 'success');
  }

  private avisar(texto: string): false {
    Swal.showValidationMessage(texto);
    return false;
  }
}
