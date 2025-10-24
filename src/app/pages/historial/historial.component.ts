import { Component, inject, signal, model, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { EquipoService } from '../../core/services/equipo.service';
import { LocalidadService } from '../../core/services/localidad.service';
import { PartidoService } from '../../core/services/partido.service';
import { ReporteService } from '../../core/services/reporte.service';
import { NotifyService } from '../shared/notify.service';

import { Equipo, Localidad, PartidoResultado } from '../../core/interfaces/models';

@Component({
  selector: 'app-historial',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historial.component.html',
  styleUrls: ['./historial.component.css']
})
export class HistorialComponent implements OnInit {
  // Filtros / creación
  fechaHoraLocal = '';
  partLocalidadId = model<number | undefined>();

  // Estado
  equipos = signal<Equipo[]>([]);
  localidades = signal<Localidad[]>([]);
  equipoLocal = model<Equipo | undefined>();
  equipoVisitante = model<Equipo | undefined>();
  partidos = signal<PartidoResultado[]>([]);

  // Servicios
  private eqService   = inject(EquipoService);
  private locService  = inject(LocalidadService);
  private partService = inject(PartidoService);
  private notify      = inject(NotifyService);
  private reporte     = inject(ReporteService);
  private router      = inject(Router);

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.eqService.getAll().subscribe({ next: d => this.equipos.set(d) });
    this.locService.getAll().subscribe({ next: d => this.localidades.set(d) });
    this.partService.getPartidoResultados().subscribe({
      next: d => this.partidos.set(d),
      error: () => this.notify.error('No se pudieron cargar partidos')
    });
  }

  private toLocalIso(dtLocal: string): string {
    const d = new Date(dtLocal);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
  }

  crearPartido(): void {
    const localidadId = this.partLocalidadId();
    const eqLocal = this.equipoLocal();
    const eqVisit = this.equipoVisitante();

    if (!this.fechaHoraLocal || !localidadId) {
      this.notify.info('Completa todos los campos');
      return;
    }
    if (!eqLocal || !eqVisit) {
      this.notify.info('Selecciona ambos equipos');
      return;
    }
    if (eqLocal.id_Equipo === eqVisit.id_Equipo) {
      this.notify.info('El equipo local y visitante no pueden ser el mismo');
      return;
    }

    const payload = {
      fechaHora: this.toLocalIso(this.fechaHoraLocal),
      // Ajusta el nombre del campo según tu API: id_Localidad / id / id_LocalidadPartido, etc.
      id: localidadId,
      id_Local: eqLocal.id_Equipo,
      id_Visitante: eqVisit.id_Equipo
    };

    this.partService.create(payload).subscribe({
      next: () => {
        // limpiar
        this.fechaHoraLocal = '';
        this.partLocalidadId.set(undefined);
        this.equipoLocal.set(undefined);
        this.equipoVisitante.set(undefined);

        this.notify.success('Agregado correctamente');
        this.cargar();
      },
      error: () => this.notify.error('Error al agregar partido')
    });
  }

  generarReporte(): void {
    this.reporte.descargarReportePartidos().subscribe({
      next: () => this.notify.success('Reporte de partidos generado correctamente'),
      error: () => this.notify.error('Error al generar el reporte de partidos')
    });
  }

  // Navegación (para usar en botones si lo prefieres)
  goTo(path: string): void {
    this.router.navigate([path]);
  }
}
