
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';

import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge, StatusDot } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { money } from '../../../utils/format';
import { useNavigation } from '../../../navigation/NavigationContext';

import {
  obtenerEstadisticas,
  rangoDelPeriodo,
  type PeriodoEstadisticas,
} from '../services/estadisticasApi';

import type {
  EstadisticasApi,
  CorteHistorialApi,
} from '../../../types/estadisticas';

const PERIODOS: {
  label: string;
  value: PeriodoEstadisticas;
}[] = [
  { label: 'día', value: 'dia' },
  { label: 'semana', value: 'semana' },
  { label: 'mes', value: 'mes' },
  { label: 'rango', value: 'rango' },
];

type CampoFecha = 'desde' | 'hasta';

const formatearFecha = (fecha: Date): string =>
  fecha.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

const formatearFechaHora = (fecha: string): string => {
  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return 'Fecha no disponible';
  }

  return valor.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const inicioDelDia = (fecha: Date): Date =>
  new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
  );

export function StatsScreen() {
  const { navigate } = useNavigation();

  const hoy = inicioDelDia(new Date());

  const [period, setPeriod] =
    useState<PeriodoEstadisticas>('dia');

  const [fechaDesde, setFechaDesde] = useState<Date>(hoy);
  const [fechaHasta, setFechaHasta] = useState<Date>(hoy);

  const [campoFecha, setCampoFecha] =
    useState<CampoFecha | null>(null);

  const [estadisticas, setEstadisticas] =
    useState<EstadisticasApi | null>(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function cargarEstadisticas() {
      try {
        setCargando(true);
        setError(null);

        const rango = rangoDelPeriodo(
          period,
          new Date(),
          period === 'rango'
            ? {
                desde: fechaDesde,
                hasta: fechaHasta,
              }
            : undefined,
        );

        const resultado = await obtenerEstadisticas(
          rango,
          controller.signal,
        );

        setEstadisticas(resultado);
      } catch (e) {
        if (controller.signal.aborted) return;

        setError(
          e instanceof Error
            ? e.message
            : 'No se pudieron cargar las estadísticas.',
        );
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    }

    cargarEstadisticas();

    return () => controller.abort();
  }, [period, fechaDesde, fechaHasta]);

  const seleccionarPeriodo = (nuevoPeriodo: PeriodoEstadisticas) => {
    setPeriod(nuevoPeriodo);

    if (nuevoPeriodo === 'rango') {
      setFechaDesde(hoy);
      setFechaHasta(hoy);
    }
  };

  const abrirSelectorFecha = (campo: CampoFecha) => {
    setCampoFecha(campo);
  };

  const cambiarFecha = (
    evento: DateTimePickerEvent,
    fechaSeleccionada?: Date,
  ) => {
    if (evento.type === 'dismissed') {
      setCampoFecha(null);
      return;
    }

    if (!fechaSeleccionada || !campoFecha) {
      setCampoFecha(null);
      return;
    }

    if (campoFecha === 'desde') {
      setFechaDesde(inicioDelDia(fechaSeleccionada));

      if (fechaSeleccionada > fechaHasta) {
        setFechaHasta(inicioDelDia(fechaSeleccionada));
      }
    } else {
      setFechaHasta(inicioDelDia(fechaSeleccionada));
    }

    setCampoFecha(null);
  };

  const s = estadisticas;

  const cortes = s?.cortes ?? [];

  const abrirDetalleCorte = (corte: CorteHistorialApi) => {
    navigate('CutDetail', {
      id: String(corte.claveCorte),
    });
  };

  return (
    <ScreenContainer title="Estadísticas">
      <View style={styles.row}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>SESIONES</Text>

          <Text style={styles.statValue}>
            {s ? s.sesionesNormales.cantidad : '—'}
          </Text>

          <StatusDot label="Datos de la API" tone="green" />
        </View>

        <View style={styles.stat}>
          <Text style={styles.statLabel}>INGRESOS</Text>

          <Text
            style={styles.statValue}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {s ? money(s.ingresosTotales, 0) : '—'}
          </Text>

          <StatusDot label="Datos de la API" tone="yellow" />
        </View>
      </View>

      <Card style={styles.chartCard}>
        <Text style={styles.chartTitle}>
          ACTIVIDAD SEGÚN PERIODO
        </Text>

        <View style={styles.filters}>
          <Text style={styles.filterText}>Filtros: </Text>

          {PERIODOS.map((p, i) => (
            <React.Fragment key={p.value}>
              <Pressable
                onPress={() => seleccionarPeriodo(p.value)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityState={{
                  selected: p.value === period,
                }}
              >
                <Text
                  style={[
                    styles.filterText,
                    p.value === period && styles.filterActive,
                  ]}
                >
                  {p.label}
                </Text>
              </Pressable>

              {i < PERIODOS.length - 1 && (
                <Text style={styles.filterText}> · </Text>
              )}
            </React.Fragment>
          ))}
        </View>

        {period === 'rango' && (
          <View style={styles.dateContainer}>
            <Text style={styles.dateLabel}>
              Selecciona el periodo que deseas consultar:
            </Text>

            <View style={styles.dateRow}>
              <View style={styles.dateColumn}>
                <Text style={styles.dateLabel}>Desde</Text>

                <Pressable
                  style={styles.dateButton}
                  onPress={() => abrirSelectorFecha('desde')}
                >
                  <Text style={styles.dateButtonText}>
                    {formatearFecha(fechaDesde)}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.dateColumn}>
                <Text style={styles.dateLabel}>Hasta</Text>

                <Pressable
                  style={styles.dateButton}
                  onPress={() => abrirSelectorFecha('hasta')}
                >
                  <Text style={styles.dateButtonText}>
                    {formatearFecha(fechaHasta)}
                  </Text>
                </Pressable>
              </View>
            </View>

            {campoFecha !== null && (
              <DateTimePicker
                value={
                  campoFecha === 'desde'
                    ? fechaDesde
                    : fechaHasta
                }
                mode="date"
                display="default"
                maximumDate={
                  campoFecha === 'desde'
                    ? fechaHasta
                    : new Date()
                }
                minimumDate={
                  campoFecha === 'hasta'
                    ? fechaDesde
                    : undefined
                }
                onChange={cambiarFecha}
              />
            )}
          </View>
        )}

        {cargando && (
          <View style={styles.message}>
            <ActivityIndicator color={colors.green} />

            <Text style={styles.messageText}>
              Consultando estadísticas...
            </Text>
          </View>
        )}

        {!cargando && error && (
          <Text style={styles.errorText}>{error}</Text>
        )}

        {!cargando && s && (
          <Text style={styles.messageText}>
            {s.sinDatos
              ? 'No hay movimientos registrados en este periodo.'
              : 'Información actualizada desde el servidor.'}
          </Text>
        )}
      </Card>

      <Card style={styles.listCard}>
        <View style={styles.head}>
          <Text style={styles.headTitle}>
            Indicadores del periodo
          </Text>

          <StatusBadge
            label={
              error
                ? 'Error'
                : cargando
                  ? 'Cargando'
                  : 'Consulta'
            }
            tone={error ? 'yellow' : 'green'}
            style={{ minWidth: 87 }}
          />
        </View>

        <View style={styles.indicators}>
          <KeyValueRow
            label="Ingresos totales"
            value={s ? money(s.ingresosTotales) : '—'}
            valueColor={colors.green}
          />

          <KeyValueRow
            label="Sesiones normales"
            value={
              s ? String(s.sesionesNormales.cantidad) : '—'
            }
          />

          <KeyValueRow
            label="Ingresos de sesiones"
            value={
              s ? money(s.sesionesNormales.ingresos) : '—'
            }
            valueColor={colors.green}
          />

          <KeyValueRow
            label="Desveladas registradas"
            value={s ? String(s.desveladas.cantidad) : '—'}
          />

          <KeyValueRow
            label="Ingresos de desveladas"
            value={s ? money(s.desveladas.ingresos) : '—'}
            valueColor={colors.green}
          />

          <KeyValueRow
            label="Efectivo"
            value={s ? money(s.formasPago.efectivo) : '—'}
          />

          <KeyValueRow
            label="Transferencias"
            value={
              s ? money(s.formasPago.transferencias) : '—'
            }
          />
        </View>
      </Card>

      <Card style={styles.listCard}>
        <View style={styles.head}>
          <Text style={styles.headTitle}>
            Estado actual de consolas
          </Text>
        </View>

        <View style={styles.indicators}>
          <KeyValueRow
            label="Total de consolas"
            value={
              s ? String(s.estadoConsolas.totalConsolas) : '—'
            }
          />

          <KeyValueRow
            label="Disponibles"
            value={
              s ? String(s.estadoConsolas.disponibles) : '—'
            }
            valueColor={colors.green}
          />

          <KeyValueRow
            label="Ocupadas"
            value={
              s ? String(s.estadoConsolas.ocupadas) : '—'
            }
            valueColor={colors.red}
          />

          <KeyValueRow
            label="Apartadas"
            value={
              s ? String(s.estadoConsolas.apartadas) : '—'
            }
            valueColor={colors.orange}
          />

          <KeyValueRow
            label="Pausadas"
            value={
              s ? String(s.estadoConsolas.pausadas) : '—'
            }
          />
        </View>
      </Card>

      <Card style={styles.listCard}>
        <View style={styles.head}>
          <Text style={styles.headTitle}>
            Historial de cortes
          </Text>

          <StatusBadge
            label={`${cortes.length} cortes`}
            tone="green"
            style={{ minWidth: 87 }}
          />
        </View>

        {cargando ? (
          <Text style={styles.messageText}>
            Cargando historial de cortes...
          </Text>
        ) : error ? (
          <Text style={styles.errorText}>
            No se pudo cargar el historial.
          </Text>
        ) : cortes.length === 0 ? (
          <Text style={styles.messageText}>
            No hay cortes registrados en este periodo.
          </Text>
        ) : (
          <View style={styles.cutList}>
            {cortes.map((corte) => (
              <Pressable
                key={corte.claveCorte}
                style={styles.cutItem}
                onPress={() => abrirDetalleCorte(corte)}
                accessibilityRole="button"
              >
                <View style={styles.cutHeader}>
                  <Text style={styles.cutTitle}>
                    Corte #{corte.claveCorte}
                  </Text>

                  <StatusBadge
                    label={
                      corte.confirmado
                        ? 'Confirmado'
                        : 'Pendiente'
                    }
                    tone={
                      corte.confirmado ? 'green' : 'yellow'
                    }
                  />
                </View>

                <Text style={styles.cutDate}>
                  {formatearFechaHora(
                    corte.fechaHoraPrecorte,
                  )}
                </Text>

                <View style={styles.cutValues}>
                  <KeyValueRow
                    label="Efectivo esperado"
                    value={money(corte.efectivoEsperado)}
                  />

                  <KeyValueRow
                    label="Efectivo contado"
                    value={money(corte.efectivoContado)}
                  />

                  <KeyValueRow
                    label="Diferencia"
                    value={money(corte.diferencia)}
                    valueColor={
                      corte.diferencia === 0
                        ? colors.green
                        : colors.orange
                    }
                  />
                </View>

                <Text style={styles.cutAction}>
                  Ver detalle del corte →
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  stat: {
    flex: 1,
    height: 99,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  statLabel: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.textMuted,
  },
  statValue: {
    fontFamily: fonts.montserratBold,
    fontSize: 22,
    color: colors.text,
  },
  chartCard: {
    paddingTop: 14,
    paddingBottom: 18,
  },
  chartTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  filterText: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.yellow,
  },
  filterActive: {
    fontFamily: fonts.montserratBold,
    textDecorationLine: 'underline',
  },
  dateContainer: {
    marginTop: 16,
    gap: 10,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateColumn: {
    flex: 1,
    gap: 7,
  },
  dateLabel: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textMuted,
  },
  dateButton: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: 9,
    padding: 11,
  },
  dateButtonText: {
    fontFamily: fonts.montserratBold,
    fontSize: 12,
    color: colors.text,
    textAlign: 'center',
  },
  listCard: {
    paddingTop: 13,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 14.5,
    color: colors.text,
  },
  indicators: {
    gap: 6,
    marginTop: 12,
  },
  message: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 16,
  },
  messageText: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 12,
  },
  errorText: {
    fontFamily: fonts.montserrat,
    fontSize: 12,
    color: colors.red,
    marginTop: 12,
  },
  cutList: {
    gap: 12,
    marginTop: 14,
  },
  cutItem: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    padding: 12,
    gap: 9,
  },
  cutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cutTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 13,
    color: colors.text,
  },
  cutDate: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textMuted,
  },
  cutValues: {
    gap: 5,
  },
  cutAction: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.yellow,
    textAlign: 'right',
    marginTop: 3,
  },
});