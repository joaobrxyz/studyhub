import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

/** Cronômetro flutuante dos simulados. Quem usa conta o tempo; aqui só é exibido. */
@Component({
  selector: 'app-cronometro',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cronometro.html',
  styleUrl: './cronometro.css'
})
export class Cronometro {
  @Input() tempo = '00:00:00';
  @Input() visivel = true;
  @Output() visivelChange = new EventEmitter<boolean>();

  recolhido = false;

  alternarVisibilidade(): void {
    this.visivel = !this.visivel;
    this.visivelChange.emit(this.visivel);
  }
}
