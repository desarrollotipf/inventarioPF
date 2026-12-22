import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Video,
  Camera,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  Eye,
  Edit,
  Trash2,
  Check,
  Copy,
  Wifi,
  Activity,
  AlertTriangle,
  Building2,
  Layers,
  RotateCcw,
  LayoutGrid,
  Table as TableIcon,
  X,
  Radio,
  CheckCircle2,
  Server,
  Download,
  FileSpreadsheet,
  RefreshCw,
  FileText,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../../services/api';
import { Badge } from '../../components/Badge';
import { HojaDeVidaCamaraModal, CamaraDetalle } from './HojaDeVidaCamaraModal';

const REAL_EXCEL_CAMARAS: CamaraDetalle[] = [
  {
    id: 'CAM-ADM-01',
    nombre: 'CAM-01 Acceso Vehicular Principal',
    sede_nombre: 'Sede Administrativa',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Portería Vehicular / Acceso Principal',
    tipo_camara: 'Bala Exterior',
    resolucion: '4MP 2K QHD',
    dvr_nombre: 'NVR DAHUA 32 PUERTOS - Rack Central',
    dvr_serial: '32CH-RACK-ADM-01',
    dvr_puertos: 32,
    total_camaras_circuito: '8 Cámaras',
    canal: 1,
    ip_direccion: '192.168.10.101',
    placa_sistemas: '1652',
    placa_inventario: '05337',
    modem: '1 - TP-LINK 4 PUERTOS GIGABIT',
    anydesk_id: '1520566861',
    estado: 'ONLINE',
    observaciones: 'LPR Lectura automática de placas, visión nocturna infrarroja 50m',
    fecha_instalacion: '2024-03-15',
    ultimo_mantenimiento: '2026-08-10',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-ADM-02',
    nombre: 'CAM-02 Recepción & Torniquetes',
    sede_nombre: 'Sede Administrativa',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Lobby Principal / Sala de Espera',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'NVR DAHUA 32 PUERTOS - Rack Central',
    dvr_serial: '32CH-RACK-ADM-01',
    dvr_puertos: 32,
    total_camaras_circuito: '8 Cámaras',
    canal: 2,
    ip_direccion: '192.168.10.102',
    placa_sistemas: '3293',
    placa_inventario: '05089',
    modem: '1 - TP-LINK 4 PUERTOS GIGABIT',
    anydesk_id: '378549236',
    estado: 'ONLINE',
    observaciones: 'Cobertura de torniquetes y registro peatonal',
    fecha_instalacion: '2024-03-15',
    ultimo_mantenimiento: '2026-08-10',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-ADM-03',
    nombre: 'CAM-03 Data Center & Racks TI',
    sede_nombre: 'Sede Administrativa',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Cuarto de Servidores & Comunicaciones',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'NVR DAHUA 32 PUERTOS - Rack Central',
    dvr_serial: '32CH-RACK-ADM-01',
    dvr_puertos: 32,
    total_camaras_circuito: '8 Cámaras',
    canal: 3,
    ip_direccion: '192.168.10.103',
    placa_sistemas: '4302',
    placa_inventario: 'N/A',
    modem: '1 - TP-LINK 4 PUERTOS GIGABIT',
    anydesk_id: '1592286397',
    estado: 'ONLINE',
    observaciones: 'Sensor de temperatura, audio bidireccional y sensor de intrusión',
    fecha_instalacion: '2024-01-10',
    ultimo_mantenimiento: '2026-08-15',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-ADM-04',
    nombre: 'CAM-04 Pasillo Gerencia & Financiera',
    sede_nombre: 'Sede Administrativa',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Piso 2 Pasillo de Oficinas',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'NVR DAHUA 32 PUERTOS - Rack Central',
    dvr_serial: '32CH-RACK-ADM-01',
    dvr_puertos: 32,
    total_camaras_circuito: '8 Cámaras',
    canal: 4,
    ip_direccion: '192.168.10.104',
    placa_sistemas: '3103',
    placa_inventario: 'N/A',
    modem: '1 - TP-LINK 4 PUERTOS GIGABIT',
    anydesk_id: '1854226475',
    estado: 'ONLINE',
    observaciones: 'Monitoreo de acceso a gerencia y auditoría',
    fecha_instalacion: '2024-04-20',
    ultimo_mantenimiento: '2026-08-10',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-ADM-05',
    nombre: 'CAM-05 Parqueadero Interno & Patio',
    sede_nombre: 'Sede Administrativa',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Parqueadero Vehicular Interno',
    tipo_camara: 'PTZ 360°',
    resolucion: '4MP 2K QHD',
    dvr_nombre: 'NVR DAHUA 32 PUERTOS - Rack Central',
    dvr_serial: '32CH-RACK-ADM-01',
    dvr_puertos: 32,
    total_camaras_circuito: '8 Cámaras',
    canal: 5,
    ip_direccion: '192.168.10.105',
    placa_sistemas: '3296',
    placa_inventario: 'N/A',
    modem: '1 - TP-LINK 4 PUERTOS GIGABIT',
    anydesk_id: '1749894729',
    estado: 'MANTENIMIENTO',
    observaciones: 'Mantenimiento programado: lubricación y calibración de domo motorizado',
    fecha_instalacion: '2023-11-05',
    ultimo_mantenimiento: '2026-09-01',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PLT-01',
    nombre: 'CAM-01 Báscula Pesaje Camionera',
    sede_nombre: 'Planta Beneficio',
    sede_tipo: 'PLANTA',
    zona: 'Báscula Pesaje Camiones Entrada',
    tipo_camara: 'Bala Exterior',
    resolucion: '4K Ultra HD',
    dvr_nombre: 'DAHUA 16 PUERTOS - 7J0B814PAZEA45F',
    dvr_serial: '7J0B814PAZEA45F',
    dvr_puertos: 16,
    total_camaras_circuito: '4 Dahua',
    canal: 1,
    ip_direccion: '192.168.20.101',
    placa_sistemas: '3566',
    placa_inventario: '05257',
    modem: 'SAGEMCOM INDUSTRIAL - 4 PUERTOS',
    anydesk_id: '1761976331',
    estado: 'ONLINE',
    observaciones: 'Lente varifocal 2.7-13.5mm para registro de carga de pollo en pie',
    fecha_instalacion: '2024-02-12',
    ultimo_mantenimiento: '2026-08-20',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PLT-02',
    nombre: 'CAM-02 Muelle de Carga & Despacho',
    sede_nombre: 'Planta Beneficio',
    sede_tipo: 'PLANTA',
    zona: 'Bahías de Carga 1 - 4',
    tipo_camara: 'Bala Exterior',
    resolucion: '4MP 2K QHD',
    dvr_nombre: 'DAHUA 16 PUERTOS - 7J0B814PAZEA45F',
    dvr_serial: '7J0B814PAZEA45F',
    dvr_puertos: 16,
    total_camaras_circuito: '4 Dahua',
    canal: 2,
    ip_direccion: '192.168.20.102',
    placa_sistemas: '3566',
    placa_inventario: '05257',
    modem: 'SAGEMCOM INDUSTRIAL - 4 PUERTOS',
    anydesk_id: '1761976331',
    estado: 'ONLINE',
    observaciones: 'Monitoreo de salida de producto refrigerado a furgones',
    fecha_instalacion: '2024-02-12',
    ultimo_mantenimiento: '2026-08-20',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PLT-03',
    nombre: 'CAM-03 Sala de Desposte & Eviscerado',
    sede_nombre: 'Planta Beneficio',
    sede_tipo: 'PLANTA',
    zona: 'Línea de Proceso Desposte',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 16 PUERTOS - 7J0B814PAZEA45F',
    dvr_serial: '7J0B814PAZEA45F',
    dvr_puertos: 16,
    total_camaras_circuito: '4 Dahua',
    canal: 3,
    ip_direccion: '192.168.20.103',
    placa_sistemas: '3566',
    placa_inventario: '05257',
    modem: 'SAGEMCOM INDUSTRIAL - 4 PUERTOS',
    anydesk_id: '1761976331',
    estado: 'ONLINE',
    observaciones: 'Carcasa inoxidable IP68 resistente a lavado a presión con detergente',
    fecha_instalacion: '2024-05-18',
    ultimo_mantenimiento: '2026-08-20',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-TOB-01',
    nombre: 'CAM-01 Acceso & Almacén Toberín',
    sede_nombre: 'Toberin',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Entrada Principal y Almacén',
    tipo_camara: 'Bala Exterior',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DASHUA 32 PUERTOSAL09181PAJF4837',
    dvr_serial: 'AL09181PAJF4837',
    dvr_puertos: 32,
    total_camaras_circuito: '24 DASHUA',
    canal: 1,
    ip_direccion: '192.168.30.101',
    placa_sistemas: '3365',
    placa_inventario: 'N/A',
    modem: '1 MOVISTAR',
    anydesk_id: '1252216393',
    estado: 'ONLINE',
    observaciones: 'Circuito de 24 cámaras Dahua con enlace de fibra Movistar',
    fecha_instalacion: '2024-01-20',
    ultimo_mantenimiento: '2026-07-30',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-FON-01',
    nombre: 'CAM-01 Ventanilla de Atención FonFiesta',
    sede_nombre: 'Sede FonFiesta',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Caja & Atención a Empleados',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DVR DAHUA 8 PUERTOS - FonFiesta',
    dvr_serial: '8CH-FONFIESTA-01',
    dvr_puertos: 8,
    total_camaras_circuito: '2 Cámaras',
    canal: 1,
    ip_direccion: '192.168.40.101',
    placa_sistemas: '4198',
    placa_inventario: '04820',
    modem: 'CLARO - 4 PUERTOS',
    anydesk_id: '1487488269',
    estado: 'ONLINE',
    observaciones: 'Micrófono de alta fidelidad para ventanilla de créditos',
    fecha_instalacion: '2024-04-15',
    ultimo_mantenimiento: '2026-08-01',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-VAN-01',
    nombre: 'CAM-01 Entrada Sede Vanti',
    sede_nombre: 'Sede Vanti',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Acceso Principal & Recepción',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DVR DAHUA 8 PUERTOS - Vanti',
    dvr_serial: '8CH-VANTI-01',
    dvr_puertos: 8,
    total_camaras_circuito: '2 Cámaras',
    canal: 1,
    ip_direccion: '192.168.50.101',
    placa_sistemas: '3104',
    placa_inventario: 'N/A',
    modem: 'MOVISTAR - 4 PUERTOS',
    anydesk_id: '1854226475',
    estado: 'ONLINE',
    observaciones: 'Enlace VPN con el rack central de Sede Administrativa',
    fecha_instalacion: '2024-05-02',
    ultimo_mantenimiento: '2026-08-05',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-EXP-01',
    nombre: 'CAM-01 Punto Express Mostrador',
    sede_nombre: 'Punto Express',
    sede_tipo: 'SEDE_ADMINISTRATIVA',
    zona: 'Mostrador de Ventas & Despacho',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DVR DAHUA 16 PUERTOS - Punto Express',
    dvr_serial: '16CH-EXPRESS-01',
    dvr_puertos: 16,
    total_camaras_circuito: '9 Dahua',
    canal: 1,
    ip_direccion: '192.168.60.101',
    placa_sistemas: '3577',
    placa_inventario: '04326',
    modem: 'CLARO - 4 PUERTOS',
    anydesk_id: 'N/A',
    estado: 'ONLINE',
    observaciones: 'Circuito de 9 cámaras Dahua cubriendo mostrador y neveras',
    fecha_instalacion: '2024-02-18',
    ultimo_mantenimiento: '2026-07-22',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-01',
    nombre: 'CAM-01 Caja 1 & Facturación 20 de Julio',
    sede_nombre: 'PDV 20 de Julio',
    sede_tipo: 'PDV',
    zona: 'Caja 1 / Facturación POS',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS - 4B00A6DPAZ3BC63',
    dvr_serial: '4B00A6DPAZ3BC63',
    dvr_puertos: 4,
    total_camaras_circuito: '2 Dahua',
    canal: 1,
    ip_direccion: '192.168.70.101',
    placa_sistemas: '3547',
    placa_inventario: 'N/A',
    modem: '1 - TP-LINK - 4 PUERTOS',
    anydesk_id: '514980022',
    estado: 'ONLINE',
    observaciones: 'Vigilancia directa sobre cajón monedero y pantalla POS',
    fecha_instalacion: '2023-09-10',
    ultimo_mantenimiento: '2026-08-15',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-02',
    nombre: 'CAM-01 Mostrador & Caja Soacha',
    sede_nombre: 'PDV Soacha',
    sede_tipo: 'PDV',
    zona: 'Caja & Pasillo Mostrador',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'ADAHUA 4 PUERTOS - 3E000CFPAGY7P7P',
    dvr_serial: '3E000CFPAGY7P7P',
    dvr_puertos: 4,
    total_camaras_circuito: '2 Dahua',
    canal: 1,
    ip_direccion: '192.168.71.101',
    placa_sistemas: '3555',
    placa_inventario: 'N/A',
    modem: '1-MODEM SAGEMCOM - 4 PUERTOS',
    anydesk_id: '1263198782',
    estado: 'ONLINE',
    observaciones: 'Enlace Sagemcom 4 puertos con AnyDesk remoto activo',
    fecha_instalacion: '2023-10-04',
    ultimo_mantenimiento: '2026-08-12',
    ciudad: 'Soacha',
  },
  {
    id: 'CAM-PDV-03',
    nombre: 'CAM-01 Caja Principal Guadalupe',
    sede_nombre: 'PDV Guadalupe',
    sede_tipo: 'PDV',
    zona: 'Línea de Cajas 1 y 2',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'AJHUA 4 PUERTOS-5L037DBPAZ9A529',
    dvr_serial: '5L037DBPAZ9A529',
    dvr_puertos: 4,
    total_camaras_circuito: '6 Dahua',
    canal: 1,
    ip_direccion: '192.168.72.101',
    placa_sistemas: '4187',
    placa_inventario: 'N/A',
    modem: '1 MITRASTAR-MSTC1B1F0EED',
    anydesk_id: '1097768539',
    estado: 'ONLINE',
    observaciones: 'Circuito de 6 cámaras Dahua con módem Mitrastar',
    fecha_instalacion: '2023-08-25',
    ultimo_mantenimiento: '2026-08-14',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-04',
    nombre: 'CAM-01 Bahía Neveras Cabaña',
    sede_nombre: 'PDV Cabaña',
    sede_tipo: 'PDV',
    zona: 'Neveras de Pollo & Caja',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 8 PUERTOS - 3E004FDPAPJ1668',
    dvr_serial: '3E004FDPAPJ1668',
    dvr_puertos: 8,
    total_camaras_circuito: '8 Dahua',
    canal: 1,
    ip_direccion: '192.168.73.101',
    placa_sistemas: '3331',
    placa_inventario: '05618',
    modem: '1 TP-LINK',
    anydesk_id: '913604212',
    estado: 'ONLINE',
    observaciones: 'Circuito completo de 8 cámaras Dahua',
    fecha_instalacion: '2024-01-14',
    ultimo_mantenimiento: '2026-08-18',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-05',
    nombre: 'CAM-01 Caja & Ingreso Engativá',
    sede_nombre: 'PDV Engativa',
    sede_tipo: 'PDV',
    zona: 'Caja & Puerta de Acceso',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS-3L0835FPAZF7206',
    dvr_serial: '3L0835FPAZF7206',
    dvr_puertos: 4,
    total_camaras_circuito: '4 Dahua',
    canal: 1,
    ip_direccion: '192.168.74.101',
    placa_sistemas: '3864',
    placa_inventario: '05627',
    modem: 'CLARO-4 PUERTOS',
    anydesk_id: 'N/A',
    estado: 'ONLINE',
    observaciones: 'Circuito de 4 cámaras Dahua con placa 3864-05627',
    fecha_instalacion: '2023-11-20',
    ultimo_mantenimiento: '2026-08-10',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-06',
    nombre: 'CAM-01 Bodega & Cajas Abastos',
    sede_nombre: 'PDV Abastos',
    sede_tipo: 'PDV',
    zona: 'Bodega de Pollo & Cajas',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS-AM02563PAJB6713',
    dvr_serial: 'AM02563PAJB6713',
    dvr_puertos: 4,
    total_camaras_circuito: '3 Dahua',
    canal: 1,
    ip_direccion: '192.168.75.101',
    placa_sistemas: '3596',
    placa_inventario: '04792',
    modem: 'N/A',
    anydesk_id: '237272964',
    estado: 'ONLINE',
    observaciones: 'Circuito de 3 cámaras Dahua en punto mayorista Abastos',
    fecha_instalacion: '2023-12-05',
    ultimo_mantenimiento: '2026-08-08',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-07',
    nombre: 'CAM-01 Entrada & Caja Kennedy',
    sede_nombre: 'PDV Kennedy',
    sede_tipo: 'PDV',
    zona: 'Caja & Pasillo Peatonal',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS - 4B00A6DPAZ25FDC',
    dvr_serial: '4B00A6DPAZ25FDC',
    dvr_puertos: 4,
    total_camaras_circuito: '3 Dahua',
    canal: 1,
    ip_direccion: '192.168.76.101',
    placa_sistemas: '5463',
    placa_inventario: 'N/A',
    modem: 'TECHNICOLOR - CGA2121',
    anydesk_id: '984992508',
    estado: 'ONLINE',
    observaciones: 'Módem Technicolor CGA2121 con AnyDesk activo',
    fecha_instalacion: '2024-02-01',
    ultimo_mantenimiento: '2026-08-11',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-08',
    nombre: 'CAM-01 Ventas Santa Rita',
    sede_nombre: 'PDV Santa rita',
    sede_tipo: 'PDV',
    zona: 'Mostrador de Pollo & Caja',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS - AM02563PAJA9FB4',
    dvr_serial: 'AM02563PAJA9FB4',
    dvr_puertos: 4,
    total_camaras_circuito: '3 Dahua',
    canal: 1,
    ip_direccion: '192.168.77.101',
    placa_sistemas: '0037',
    placa_inventario: 'N/A',
    modem: 'CLARO-4 PUERTOS',
    anydesk_id: '1487488269',
    estado: 'ONLINE',
    observaciones: 'Circuito de 3 cámaras Dahua con placa 0037',
    fecha_instalacion: '2024-01-18',
    ultimo_mantenimiento: '2026-08-16',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-09',
    nombre: 'CAM-01 Atención Pradera',
    sede_nombre: 'PDV Pradera',
    sede_tipo: 'PDV',
    zona: 'Caja & Salón de Ventas',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS - AM02563PAJ57FB2',
    dvr_serial: 'AM02563PAJ57FB2',
    dvr_puertos: 4,
    total_camaras_circuito: '3 Dahua',
    canal: 1,
    ip_direccion: '192.168.78.101',
    placa_sistemas: '3681',
    placa_inventario: 'N/A',
    modem: 'CLARO 5 PUERTOS',
    anydesk_id: 'N/A',
    estado: 'ONLINE',
    observaciones: 'Circuito de 3 cámaras Dahua con módem Claro 5 puertos',
    fecha_instalacion: '2024-03-02',
    ultimo_mantenimiento: '2026-08-14',
    ciudad: 'Bogotá',
  },
  {
    id: 'CAM-PDV-10',
    nombre: 'CAM-01 Despachos Fusagasugá',
    sede_nombre: 'PDV Fusagasuga',
    sede_tipo: 'PDV',
    zona: 'Caja & Neveras de Mostrador',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS-3A00914PAPDJ757',
    dvr_serial: '3A00914PAPDJ757',
    dvr_puertos: 4,
    total_camaras_circuito: '3 Dahua',
    canal: 1,
    ip_direccion: '192.168.79.101',
    placa_sistemas: '0110',
    placa_inventario: 'N/A',
    modem: '1 MOVISTAR 4 PUERTOS',
    anydesk_id: '135344663',
    estado: 'ONLINE',
    observaciones: 'Circuito de 3 cámaras Dahua con placa 0110 en Fusagasugá',
    fecha_instalacion: '2023-11-12',
    ultimo_mantenimiento: '2026-08-05',
    ciudad: 'Fusagasugá',
  },
  {
    id: 'CAM-PDV-11',
    nombre: 'CAM-01 Cajas Tunja',
    sede_nombre: 'PDV Tunja',
    sede_tipo: 'PDV',
    zona: 'Caja Principal & Mostrador',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DASHUA 4 PUERTOS-4B00A6DPAZ90F3E',
    dvr_serial: '4B00A6DPAZ90F3E',
    dvr_puertos: 4,
    total_camaras_circuito: '4 Dahua',
    canal: 1,
    ip_direccion: '192.168.80.101',
    placa_sistemas: '5055',
    placa_inventario: 'N/A',
    modem: 'CLARO - 4 PUERTOS',
    anydesk_id: '606009378',
    estado: 'ONLINE',
    observaciones: 'Circuito de 4 cámaras Dahua en ciudad de Tunja',
    fecha_instalacion: '2023-10-25',
    ultimo_mantenimiento: '2026-08-02',
    ciudad: 'Tunja',
  },
  {
    id: 'CAM-PDV-12',
    nombre: 'CAM-01 Ventas Chiquinquirá',
    sede_nombre: 'PDV Chiquinquira',
    sede_tipo: 'PDV',
    zona: 'Caja & Acceso Peatonal',
    tipo_camara: 'Domo IP',
    resolucion: '1080p Full HD',
    dvr_nombre: 'DAHUA 4 PUERTOS-3H05CD6PAZEF5CB',
    dvr_serial: '3H05CD6PAZEF5CB',
    dvr_puertos: 4,
    total_camaras_circuito: '7 Dahua',
    canal: 1,
    ip_direccion: '192.168.81.101',
    placa_sistemas: 'N/A',
    placa_inventario: 'N/A',
    modem: 'MOVISTAR',
    anydesk_id: '1567384998',
    estado: 'ONLINE',
    observaciones: 'Circuito de 7 cámaras Dahua en Chiquinquirá',
    fecha_instalacion: '2023-09-18',
    ultimo_mantenimiento: '2026-08-01',
    ciudad: 'Chiquinquirá',
  },
];

export const CamarasSedesSection: React.FC = () => {
  // Persistence in localStorage
  const [camaras, setCamaras] = useState<CamaraDetalle[]>(() => {
    try {
      const saved = localStorage.getItem('cctv_camaras_sedes_pf_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return REAL_EXCEL_CAMARAS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('cctv_camaras_sedes_pf_v2', JSON.stringify(camaras));
    } catch (e) {
      console.error(e);
    }
  }, [camaras]);

  // Catalog of Sedes from Backend
  const { data: sedesList } = useQuery({
    queryKey: ['catalogosSedesCctv'],
    queryFn: async () => {
      try {
        const res = await api.get('/catalogos/sedes');
        return Array.isArray(res.data) ? res.data : [];
      } catch {
        return [];
      }
    },
  });

  // State Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSede, setSelectedSede] = useState('');
  const [selectedTipo, setSelectedTipo] = useState('');
  const [selectedEstado, setSelectedEstado] = useState('');
  const [lugarFilter, setLugarFilter] = useState<'ALL' | 'SEDES' | 'PDV'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modal State for Hoja de Vida 360
  const [selectedCamaraHojaVida, setSelectedCamaraHojaVida] = useState<CamaraDetalle | null>(null);

  // Modal State for Edit / Create
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingCamara, setEditingCamara] = useState<CamaraDetalle | null>(null);
  const [formData, setFormData] = useState<Partial<CamaraDetalle>>({});

  // Copy feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered List
  const filteredCamaras = useMemo(() => {
    return camaras.filter((cam) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        !term ||
        cam.nombre.toLowerCase().includes(term) ||
        cam.sede_nombre.toLowerCase().includes(term) ||
        cam.zona.toLowerCase().includes(term) ||
        cam.ip_direccion.toLowerCase().includes(term) ||
        cam.dvr_nombre.toLowerCase().includes(term) ||
        (cam.placa_sistemas && cam.placa_sistemas.toLowerCase().includes(term)) ||
        (cam.placa_inventario && cam.placa_inventario.toLowerCase().includes(term));

      const matchesSede = !selectedSede || cam.sede_nombre === selectedSede;
      const matchesTipo = !selectedTipo || cam.tipo_camara === selectedTipo;
      const matchesEstado = !selectedEstado || cam.estado === selectedEstado;

      const isPdv = cam.sede_tipo === 'PDV' || cam.sede_nombre.toLowerCase().startsWith('pdv');
      const matchesLugar =
        lugarFilter === 'ALL'
          ? true
          : lugarFilter === 'PDV'
          ? isPdv
          : !isPdv;

      return matchesSearch && matchesSede && matchesTipo && matchesEstado && matchesLugar;
    });
  }, [camaras, searchTerm, selectedSede, selectedTipo, selectedEstado, lugarFilter]);

  // Statistics
  const stats = useMemo(() => {
    const total = filteredCamaras.length;
    const online = filteredCamaras.filter((c) => c.estado === 'ONLINE').length;
    const mantenimiento = filteredCamaras.filter((c) => c.estado === 'MANTENIMIENTO').length;
    const offline = filteredCamaras.filter((c) => c.estado === 'OFFLINE').length;
    const sedesUnicas = new Set(filteredCamaras.map((c) => c.sede_nombre)).size;

    return { total, online, mantenimiento, offline, sedesUnicas };
  }, [filteredCamaras]);

  // Export filtered cameras to coherent Excel
  const handleExportExcel = () => {
    const rows = filteredCamaras.map((c) => ({
      'ID Sistema': c.id,
      'Nombre de Cámara': c.nombre,
      'Sede / Lugar': c.sede_nombre,
      'Tipo de Sede': c.sede_tipo || (c.sede_nombre.toLowerCase().startsWith('pdv') ? 'PDV' : 'SEDE ADMINISTRATIVA'),
      'Zona / Ubicación Exacta': c.zona,
      'Placa Sistemas TI': c.placa_sistemas || 'N/A',
      'Placa Inventario Físico': c.placa_inventario || 'N/A',
      'Tipo de Cámara': c.tipo_camara,
      'Resolución Óptica': c.resolucion,
      'Grabador DVR / NVR Conectado': c.dvr_nombre,
      'Serial Grabador DVR': c.dvr_serial || 'N/A',
      'Canal Asignado': c.canal,
      'Total Cámaras Circuito': c.total_camaras_circuito || 'N/A',
      'Módem de Conexión': c.modem || 'N/A',
      'AnyDesk Circuito': c.anydesk_id || 'N/A',
      'Dirección IP': c.ip_direccion,
      'Estado de Señal': c.estado,
      'Ciudad': c.ciudad || 'Bogotá',
      'Observaciones Técnicas': c.observaciones || '',
      'Fecha Instalación': c.fecha_instalacion || '',
      'Última Inspección': c.ultimo_mantenimiento || '',
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, 'Hoja de Vida Cámaras CCTV');
    const dateStr = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Hojas_De_Vida_Camaras_${lugarFilter}_${dateStr}.xlsx`);
  };

  // Modal open helpers
  const handleOpenCreate = () => {
    setEditingCamara(null);
    setFormData({
      nombre: `CAM-${String(camaras.length + 1).padStart(2, '0')} Nueva Cámara`,
      sede_nombre: selectedSede || 'Sede Administrativa',
      zona: '',
      tipo_camara: 'Domo IP',
      resolucion: '1080p Full HD',
      dvr_nombre: 'NVR DAHUA 32 PUERTOS - Rack Central',
      dvr_serial: 'DAHUA-NVR-32CH',
      dvr_puertos: 32,
      total_camaras_circuito: '8 Cámaras',
      canal: (camaras.length % 16) + 1,
      ip_direccion: '192.168.10.120',
      placa_sistemas: 'N/A',
      placa_inventario: 'N/A',
      modem: 'SAGEMCOM / TP-LINK',
      anydesk_id: 'N/A',
      estado: 'ONLINE',
      observaciones: '',
      ciudad: 'Bogotá',
    });
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (cam: CamaraDetalle) => {
    setEditingCamara(cam);
    setFormData({ ...cam });
    setIsEditModalOpen(true);
  };

  const handleDelete = (id: string | number) => {
    if (confirm('¿Estás seguro de eliminar este canal de cámara de la sede?')) {
      setCamaras((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre || !formData.sede_nombre) return;

    if (editingCamara) {
      setCamaras((prev) =>
        prev.map((c) => (c.id === editingCamara.id ? ({ ...c, ...formData } as CamaraDetalle) : c))
      );
      if (selectedCamaraHojaVida?.id === editingCamara.id) {
        setSelectedCamaraHojaVida({ ...selectedCamaraHojaVida, ...formData } as CamaraDetalle);
      }
    } else {
      const newCam: CamaraDetalle = {
        id: `CAM-SEDE-${Date.now()}`,
        nombre: formData.nombre || 'Cámara Sede',
        sede_nombre: formData.sede_nombre || 'Sede Administrativa',
        sede_tipo: formData.sede_nombre?.toLowerCase().startsWith('pdv') ? 'PDV' : 'SEDE_ADMINISTRATIVA',
        zona: formData.zona || 'Ubicación General',
        tipo_camara: formData.tipo_camara || 'Domo IP',
        resolucion: formData.resolucion || '1080p Full HD',
        dvr_nombre: formData.dvr_nombre || 'NVR Sede',
        dvr_serial: formData.dvr_serial || 'DAHUA-NVR',
        dvr_puertos: formData.dvr_puertos || 16,
        total_camaras_circuito: formData.total_camaras_circuito || '4 Cámaras',
        canal: Number(formData.canal) || 1,
        ip_direccion: formData.ip_direccion || '192.168.10.100',
        placa_sistemas: formData.placa_sistemas || 'N/A',
        placa_inventario: formData.placa_inventario || 'N/A',
        modem: formData.modem || 'N/A',
        anydesk_id: formData.anydesk_id || 'N/A',
        estado: (formData.estado as any) || 'ONLINE',
        observaciones: formData.observaciones || '',
        fecha_instalacion: new Date().toISOString().split('T')[0],
        ultimo_mantenimiento: new Date().toISOString().split('T')[0],
        ciudad: formData.ciudad || 'Bogotá',
      };
      setCamaras((prev) => [newCam, ...prev]);
    }
    setIsEditModalOpen(false);
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedSede('');
    setSelectedTipo('');
    setSelectedEstado('');
    setLugarFilter('ALL');
  };

  const hasActiveFilters = Boolean(
    searchTerm || selectedSede || selectedTipo || selectedEstado || lugarFilter !== 'ALL'
  );

  const availableSedes = useMemo(() => {
    const list = new Set<string>();
    camaras.forEach((c) => list.add(c.sede_nombre));
    if (Array.isArray(sedesList)) {
      sedesList.forEach((s: any) => list.add(s.nombre));
    }
    return Array.from(list).sort();
  }, [camaras, sedesList]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#FFFFFF] p-6 rounded-3xl border border-[#CBD5E1] shadow-2xl">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2F8] border border-[#CBD5E1] text-[#1D4ED8] text-xs font-bold uppercase tracking-wider">
            <Video className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Circuito Cerrado de Televisión & Videovigilancia</span>
          </div>
          <h1 className="text-2xl font-black text-[#141D3B] tracking-tight flex items-center gap-3">
            <span>Cámaras de Seguridad & Hoja de Vida CCTV</span>
            <span className="text-xs bg-[#DD1A2B]/20 text-[#1E3A8A] border border-[#1D4ED8]/30 px-2.5 py-0.5 rounded-full font-bold">
              {stats.total} Canales Activos
            </span>
          </h1>
          <p className="text-xs text-[#334155] font-medium max-w-2xl leading-relaxed">
            Hojas de vida completas de cámaras, placas de identificación, asociación a grabadores DVR/NVR Dahua, enlaces módem y monitoreo de streaming de sedes y puntos de venta.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Export Filtered Excel Button */}
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-2xl bg-[#EEF2F8] hover:bg-[#E2E8F0] active:bg-[#FFFFFF] text-[#141D3B] text-xs font-bold border border-[#CBD5E1] flex items-center gap-2 transition-all cursor-pointer shadow-md"
            title="Exportar archivo Excel coherente con el filtro actual de lugar"
          >
            <Download className="w-4 h-4 text-[#1D4ED8]" />
            <span>Exportar Excel Filtrado</span>
          </button>

          {/* Grid / Table View Switcher */}
          <div className="flex items-center gap-1.5 bg-[#EEF2F8] border border-[#CBD5E1] p-1.5 rounded-2xl">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#DD1A2B] text-white shadow-md'
                  : 'text-[#334155] hover:text-[#141D3B]'
              }`}
              title="Vista de tarjetas de monitores"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Tarjetas</span>
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#DD1A2B] text-white shadow-md'
                  : 'text-[#334155] hover:text-[#141D3B]'
              }`}
              title="Vista en tabla técnica"
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Tabla</span>
            </button>
          </div>

          <button
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-2xl bg-[#DD1A2B] hover:bg-[#C41625] active:bg-[#A8121F] text-white text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#6EA0FF]/20 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Cámara</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#CBD5E1] shadow-lg flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8] shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
              Total Cámaras
            </div>
            <div className="text-2xl font-black text-[#141D3B]">{stats.total}</div>
            <div className="text-[10px] text-[#52607A]">En {stats.sedesUnicas} sedes / tiendas</div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#CBD5E1] shadow-lg flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center text-[#10B981] shrink-0">
            <Activity className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
              Señal En Vivo (Online)
            </div>
            <div className="text-2xl font-black text-[#10B981]">{stats.online}</div>
            <div className="text-[10px] text-[#10B981] font-semibold">
              {stats.total > 0 ? Math.round((stats.online / stats.total) * 100) : 0}% Operativas
            </div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#CBD5E1] shadow-lg flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#F8C901]/15 border border-[#1E2956]/30 flex items-center justify-center text-[#A16207] shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
              En Mantenimiento
            </div>
            <div className="text-2xl font-black text-[#A16207]">{stats.mantenimiento}</div>
            <div className="text-[10px] text-[#334155]">Calibración / Ajuste</div>
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#CBD5E1] shadow-lg flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#EEF2F8] border border-[#CBD5E1] flex items-center justify-center text-[#1E3A8A] shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#334155]">
              Lugares Monitoreados
            </div>
            <div className="text-2xl font-black text-[#141D3B]">{stats.sedesUnicas}</div>
            <div className="text-[10px] text-[#52607A]">Cobertura continua</div>
          </div>
        </div>
      </div>

      {/* Filter Bar with Lugar (Sedes vs PDV) */}
      <div className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#CBD5E1] space-y-3 shadow-lg">
        {/* Quick Lugar Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#CBD5E1]/60 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-[#334155] font-bold mr-1">Filtrar por Lugar:</span>
            <button
              onClick={() => setLugarFilter('ALL')}
              className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                lugarFilter === 'ALL'
                  ? 'bg-[#DD1A2B] text-white shadow-sm'
                  : 'bg-[#EEF2F8] text-[#334155] hover:text-[#141D3B]'
              }`}
            >
              Todos los Lugares ({camaras.length})
            </button>
            <button
              onClick={() => setLugarFilter('SEDES')}
              className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                lugarFilter === 'SEDES'
                  ? 'bg-[#DD1A2B] text-white shadow-sm'
                  : 'bg-[#EEF2F8] text-[#334155] hover:text-[#141D3B]'
              }`}
            >
              Solo Sedes Administrativas & Plantas
            </button>
            <button
              onClick={() => setLugarFilter('PDV')}
              className={`px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
                lugarFilter === 'PDV'
                  ? 'bg-[#DD1A2B] text-white shadow-sm'
                  : 'bg-[#EEF2F8] text-[#334155] hover:text-[#141D3B]'
              }`}
            >
              Solo Puntos de Venta (PDV)
            </button>
          </div>

          <div className="text-[#334155] text-[11px]">
            Mostrando <strong>{filteredCamaras.length}</strong> cámaras filtradas
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#52607A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por cámara, placa, sede, DVR o IP..."
              className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl pl-10 pr-4 py-2 text-xs text-[#141D3B] placeholder-[#64748B] focus:outline-none transition-all"
            />
          </div>

          {/* Sede Filter */}
          <select
            value={selectedSede}
            onChange={(e) => setSelectedSede(e.target.value)}
            className="bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
          >
            <option value="">Todas las Sedes / Lugares</option>
            {availableSedes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* Tipo Filter */}
          <select
            value={selectedTipo}
            onChange={(e) => setSelectedTipo(e.target.value)}
            className="bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
          >
            <option value="">Todos los Tipos de Cámara</option>
            <option value="Domo IP">Domo IP</option>
            <option value="Bala Exterior">Bala Exterior</option>
            <option value="PTZ 360°">PTZ 360° Motorizada</option>
            <option value="Ojo de Pez">Ojo de Pez (360°)</option>
          </select>

          {/* Estado Filter */}
          <select
            value={selectedEstado}
            onChange={(e) => setSelectedEstado(e.target.value)}
            className="bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3 py-2 text-xs text-[#141D3B] focus:outline-none"
          >
            <option value="">Todos los Estados</option>
            <option value="ONLINE">ONLINE (Transmitiendo en vivo)</option>
            <option value="MANTENIMIENTO">MANTENIMIENTO</option>
            <option value="OFFLINE">OFFLINE</option>
          </select>
        </div>

        {/* Quick Filter Reset */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-[#CBD5E1]/60 text-xs">
            <span className="text-[#1D4ED8] font-bold">• Filtros aplicados sobre el catálogo</span>
            <button
              onClick={clearFilters}
              className="inline-flex items-center gap-1 text-[#334155] hover:text-[#141D3B] px-2.5 py-1 rounded-lg bg-[#EEF2F8] border border-[#CBD5E1] hover:border-[#1D4ED8] transition-colors cursor-pointer text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar filtros</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content Area: Grid or Table */}
      {filteredCamaras.length === 0 ? (
        <div className="bg-[#FFFFFF] p-12 text-center text-[#334155] rounded-3xl border border-[#CBD5E1] font-medium space-y-3">
          <Camera className="w-12 h-12 text-[#52607A] mx-auto stroke-1" />
          <p className="text-base text-[#141D3B] font-bold">No se encontraron cámaras con los filtros aplicados.</p>
          <p className="text-xs">Prueba cambiando el filtro de lugar o los criterios de búsqueda.</p>
          <button
            onClick={clearFilters}
            className="px-4 py-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#141D3B] text-xs font-bold border border-[#CBD5E1] transition-colors cursor-pointer inline-flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restablecer Filtros</span>
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* VISTA TARJETAS CCTV CON BOTÓN HOJA DE VIDA 360 */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCamaras.map((cam) => {
            const isOnline = cam.estado === 'ONLINE';
            const isMantenimiento = cam.estado === 'MANTENIMIENTO';

            return (
              <div
                key={cam.id}
                className="bg-[#FFFFFF] rounded-3xl border border-[#CBD5E1] hover:border-[#1D4ED8] transition-all duration-200 p-5 flex flex-col justify-between hover:-translate-y-0.5 shadow-xl group"
              >
                <div className="space-y-4">
                  {/* Top Monitor Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#EEF2F8] border border-[#CBD5E1] text-[#1E3A8A] font-bold">
                          CH-{String(cam.canal).padStart(2, '0')}
                        </span>
                        <span className="text-xs font-bold text-[#141D3B] flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          {cam.sede_nombre}
                        </span>
                      </div>
                      <h3 className="font-extrabold text-[#141D3B] text-sm group-hover:text-[#1D4ED8] transition-colors line-clamp-1">
                        {cam.nombre}
                      </h3>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border shrink-0 ${
                        isOnline
                          ? 'bg-[#10B981]/15 text-[#10B981] border-[#10B981]/30'
                          : isMantenimiento
                          ? 'bg-[#F8C901]/15 text-[#A16207] border-[#1E2956]/30'
                          : 'bg-[#DD1A2B]/15 text-[#B91C1C] border-[#EF4444]/30'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isOnline ? 'bg-[#10B981] animate-ping' : isMantenimiento ? 'bg-[#F8C901]' : 'bg-[#DD1A2B]'
                        }`}
                      />
                      <span>{cam.estado}</span>
                    </div>
                  </div>

                  {/* Simulated Camera Screen Card */}
                  <div
                    onClick={() => setSelectedCamaraHojaVida(cam)}
                    className="relative rounded-2xl bg-[#F4F6FB] border border-[#CBD5E1] p-4 overflow-hidden aspect-video flex flex-col justify-between shadow-inner cursor-pointer hover:border-[#1D4ED8] transition-colors"
                    title="Clic para ver Hoja de Vida 360°"
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(#1E2956_1px,transparent_1px)] [background-size:12px_12px] opacity-30 pointer-events-none" />

                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-[#334155]">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-white font-bold tracking-widest uppercase">REC</span>
                        <span>• {cam.resolucion}</span>
                      </div>
                      <div className="text-[#1E3A8A] font-bold">{cam.tipo_camara}</div>
                    </div>

                    <div className="relative z-10 my-auto text-center space-y-1">
                      <div className="w-10 h-10 rounded-2xl bg-[#FFFFFF]/80 border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8] mx-auto shadow-md group-hover:scale-110 transition-transform">
                        <Camera className="w-5 h-5" />
                      </div>
                      <div className="text-[11px] font-semibold text-[#141D3B] truncate max-w-[90%] mx-auto">
                        {cam.zona || 'Área General'}
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono text-[#334155] pt-1 border-t border-[#CBD5E1]/40">
                      <span className="truncate max-w-[140px] text-[#1E3A8A]">{cam.dvr_nombre}</span>
                      <span className="text-[10px] text-[#1D4ED8] font-bold underline flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        <span>Ver Ficha 360°</span>
                      </span>
                    </div>
                  </div>

                  {/* Camera Details with Placas & DVR */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[#334155]">
                      <span>Zona exacta:</span>
                      <span className="font-semibold text-[#141D3B] truncate max-w-[170px]">
                        {cam.zona || 'N/A'}
                      </span>
                    </div>

                    {/* Placas Highlight */}
                    <div className="flex items-center justify-between text-[#334155] bg-[#EEF2F8] px-3 py-1.5 rounded-xl border border-[#CBD5E1]">
                      <span>Placas:</span>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        {cam.placa_sistemas && cam.placa_sistemas !== 'N/A' && (
                          <span className="text-[#1E3A8A] font-bold">Sist: {cam.placa_sistemas}</span>
                        )}
                        {cam.placa_inventario && cam.placa_inventario !== 'N/A' && (
                          <span className="text-[#334155]">Inv: {cam.placa_inventario}</span>
                        )}
                        {(!cam.placa_sistemas || cam.placa_sistemas === 'N/A') && (!cam.placa_inventario || cam.placa_inventario === 'N/A') && (
                          <span className="text-[#52607A]">Sin placa</span>
                        )}
                      </div>
                    </div>

                    {/* DVR Info */}
                    <div className="flex items-center justify-between text-[11px] text-[#334155]">
                      <span>Conectada al DVR:</span>
                      <span className="font-mono text-[#1E3A8A] font-semibold truncate max-w-[160px]" title={cam.dvr_nombre}>
                        {cam.dvr_nombre}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-4 mt-4 border-t border-[#CBD5E1] flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedCamaraHojaVida(cam)}
                    className="px-3 py-1.5 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Hoja de Vida</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEdit(cam)}
                      className="p-1.5 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#141D3B] border border-[#CBD5E1] transition-colors cursor-pointer"
                      title="Editar configuración"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(cam.id)}
                      className="p-1.5 rounded-xl bg-[#EEF2F8] hover:bg-[#DD1A2B] text-[#334155] hover:text-white border border-[#CBD5E1] transition-colors cursor-pointer"
                      title="Eliminar cámara"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VISTA TABLA TÉCNICA DETALLADA */
        <div className="rounded-2xl border border-[#CBD5E1] bg-[#FFFFFF] overflow-hidden shadow-2xl">
          <div className="overflow-x-auto max-h-[70vh]">
            <table className="w-full text-left border-collapse whitespace-nowrap text-xs">
              <thead className="sticky top-0 z-20 bg-[#EEF2F8] border-b border-[#CBD5E1] shadow-sm">
                <tr className="text-[11px] font-bold uppercase tracking-wider text-[#141D3B] divide-x divide-[#CBD5E1]">
                  <th className="py-3 px-3.5 bg-[#EEF2F8] sticky left-0 z-30">CH</th>
                  <th className="py-3 px-3.5 bg-[#EEF2F8] sticky left-14 z-30">Nombre Cámara</th>
                  <th className="py-3 px-3.5">De Dónde Es (Sede / Lugar)</th>
                  <th className="py-3 px-3.5">Ubicación / Zona Exacta</th>
                  <th className="py-3 px-3.5">Placa Sistemas</th>
                  <th className="py-3 px-3.5">Placa Inv</th>
                  <th className="py-3 px-3.5">Grabador DVR / NVR Conectado</th>
                  <th className="py-3 px-3.5">Tipo & Resolución</th>
                  <th className="py-3 px-3.5">Dirección IP</th>
                  <th className="py-3 px-3.5 text-center">Estado</th>
                  <th className="py-3 px-3.5 sticky right-0 z-30 bg-[#EEF2F8] text-center">Hoja de Vida / Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#CBD5E1] bg-[#FFFFFF]">
                {filteredCamaras.map((cam) => {
                  const isOnline = cam.estado === 'ONLINE';
                  const isMantenimiento = cam.estado === 'MANTENIMIENTO';

                  return (
                    <tr
                      key={cam.id}
                      className="hover:bg-[#EEF2F8]/60 transition-colors divide-x divide-[#CBD5E1] cursor-pointer"
                      onClick={() => setSelectedCamaraHojaVida(cam)}
                    >
                      <td className="py-2.5 px-3.5 sticky left-0 z-10 bg-[#FFFFFF] font-mono text-[#1E3A8A] font-bold">
                        {cam.canal}
                      </td>
                      <td className="py-2.5 px-3.5 sticky left-14 z-10 bg-[#FFFFFF] font-bold text-[#141D3B]">
                        <div className="flex items-center gap-2">
                          <Camera className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          <span>{cam.nombre}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-[#141D3B] font-semibold">
                        {cam.sede_nombre}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#334155]">
                        {cam.zona || 'N/A'}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono font-bold text-[#1E3A8A]">
                        {cam.placa_sistemas || 'N/A'}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-[#334155]">
                        {cam.placa_inventario || 'N/A'}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#1E3A8A] font-medium max-w-[200px] truncate" title={cam.dvr_nombre}>
                        {cam.dvr_nombre}
                      </td>
                      <td className="py-2.5 px-3.5 text-[#334155]">
                        <span>{cam.tipo_camara} • {cam.resolucion}</span>
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-[#334155]" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleCopy(cam.ip_direccion, String(cam.id))}
                          className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer bg-[#EEF2F8] px-2 py-0.5 rounded border border-[#CBD5E1]"
                          title="Copiar IP"
                        >
                          <span>{cam.ip_direccion}</span>
                          {copiedId === String(cam.id) ? (
                            <Check className="w-3 h-3 text-[#10B981]" />
                          ) : (
                            <Copy className="w-3 h-3 text-[#52607A]" />
                          )}
                        </button>
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <Badge
                          variant={isOnline ? 'success' : isMantenimiento ? 'warning' : 'danger'}
                        >
                          {cam.estado}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3.5 sticky right-0 z-10 bg-[#FFFFFF] text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedCamaraHojaVida(cam)}
                            className="px-2.5 py-1 rounded-lg bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1"
                            title="Ver Hoja de Vida Completa"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Ficha</span>
                          </button>
                          <button
                            onClick={() => handleOpenEdit(cam)}
                            className="p-1 rounded-lg bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#141D3B] border border-[#CBD5E1] text-xs transition-colors cursor-pointer"
                            title="Editar cámara"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(cam.id)}
                            className="p-1 rounded-lg bg-[#EEF2F8] hover:bg-[#DD1A2B] text-[#334155] hover:text-white border border-[#CBD5E1] text-xs transition-colors cursor-pointer"
                            title="Eliminar cámara"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Hoja de Vida 360 de la Cámara */}
      {selectedCamaraHojaVida && (
        <HojaDeVidaCamaraModal
          camara={selectedCamaraHojaVida}
          onClose={() => setSelectedCamaraHojaVida(null)}
          onEdit={(c) => {
            setSelectedCamaraHojaVida(null);
            handleOpenEdit(c);
          }}
        />
      )}

      {/* Modal: Crear / Editar Cámara */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#FFFFFF] border border-[#CBD5E1] w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-scaleIn flex flex-col max-h-[90vh]">
            <div className="p-5 bg-[#EEF2F8] border-b border-[#CBD5E1] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FFFFFF] border border-[#CBD5E1] flex items-center justify-center text-[#1D4ED8]">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#141D3B]">
                    {editingCamara ? 'Editar Configuración de Cámara' : 'Registrar Cámara en Sede / PDV'}
                  </h3>
                  <p className="text-xs text-[#334155]">
                    Vincula la cámara a su DVR, define sus placas y ubicación en sede.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-xl bg-[#FFFFFF] text-[#334155] hover:text-white border border-[#CBD5E1] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Nombre / Identificador de la Cámara *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nombre || ''}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    placeholder="Ej. CAM-01 Entrada Báscula Vehicular"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    De Dónde Es (Sede / PDV) *
                  </label>
                  <select
                    required
                    value={formData.sede_nombre || ''}
                    onChange={(e) => setFormData({ ...formData, sede_nombre: e.target.value })}
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  >
                    {availableSedes.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Zona / Ubicación Exacta
                  </label>
                  <input
                    type="text"
                    value={formData.zona || ''}
                    onChange={(e) => setFormData({ ...formData, zona: e.target.value })}
                    placeholder="Ej. Portería, Cajas, Cavas"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Placa de Sistemas TI
                  </label>
                  <input
                    type="text"
                    value={formData.placa_sistemas || ''}
                    onChange={(e) => setFormData({ ...formData, placa_sistemas: e.target.value })}
                    placeholder="Ej. 1652, 3566, 3547"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Placa de Inventario Físico
                  </label>
                  <input
                    type="text"
                    value={formData.placa_inventario || ''}
                    onChange={(e) => setFormData({ ...formData, placa_inventario: e.target.value })}
                    placeholder="Ej. 05337, 05257"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Grabador DVR / NVR al que está conectada *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.dvr_nombre || ''}
                    onChange={(e) => setFormData({ ...formData, dvr_nombre: e.target.value })}
                    placeholder="Ej. DAHUA 16 PUERTOS - 7J0B814PAZEA45F"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Canal Asignado (1 - 64)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={64}
                    value={formData.canal || 1}
                    onChange={(e) => setFormData({ ...formData, canal: parseInt(e.target.value, 10) || 1 })}
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Dirección IP / Puerto
                  </label>
                  <input
                    type="text"
                    value={formData.ip_direccion || ''}
                    onChange={(e) => setFormData({ ...formData, ip_direccion: e.target.value })}
                    placeholder="Ej. 192.168.10.101"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Tipo de Cámara
                  </label>
                  <select
                    value={formData.tipo_camara || 'Domo IP'}
                    onChange={(e) => setFormData({ ...formData, tipo_camara: e.target.value })}
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  >
                    <option value="Domo IP">Domo IP</option>
                    <option value="Bala Exterior">Bala Exterior</option>
                    <option value="PTZ 360°">PTZ 360° Motorizada</option>
                    <option value="Ojo de Pez">Ojo de Pez (360°)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Resolución
                  </label>
                  <select
                    value={formData.resolucion || '1080p Full HD'}
                    onChange={(e) => setFormData({ ...formData, resolucion: e.target.value })}
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  >
                    <option value="1080p Full HD">1080p Full HD (2MP)</option>
                    <option value="4MP 2K QHD">4MP 2K QHD</option>
                    <option value="4K Ultra HD">4K Ultra HD (8MP)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Módem / Router
                  </label>
                  <input
                    type="text"
                    value={formData.modem || ''}
                    onChange={(e) => setFormData({ ...formData, modem: e.target.value })}
                    placeholder="Ej. SAGEMCOM, TP-LINK, CLARO"
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Estado de Señal
                  </label>
                  <select
                    value={formData.estado || 'ONLINE'}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.value as any })}
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none"
                  >
                    <option value="ONLINE">ONLINE (Transmitiendo en vivo)</option>
                    <option value="MANTENIMIENTO">MANTENIMIENTO</option>
                    <option value="OFFLINE">OFFLINE</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-[#141D3B] mb-1">
                    Observaciones Técnicas
                  </label>
                  <textarea
                    rows={2}
                    value={formData.observaciones || ''}
                    onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                    placeholder="Detalles de lente, visión nocturna, sensor..."
                    className="w-full bg-[#EEF2F8] border border-[#CBD5E1] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-xl px-3.5 py-2 text-xs text-[#141D3B] focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#CBD5E1] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[#EEF2F8] hover:bg-[#E2E8F0] text-[#334155] hover:text-[#141D3B] text-xs font-bold transition-colors cursor-pointer border border-[#CBD5E1]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#DD1A2B] hover:bg-[#C41625] text-white text-xs font-extrabold transition-all shadow-lg cursor-pointer flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingCamara ? 'Guardar Cambios' : 'Registrar Cámara'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
