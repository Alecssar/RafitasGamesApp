
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PrimaryButton } from '../../components/Buttons';
import { ListCard } from '../../components/Card';
import { ScreenContainer } from '../../components/ScreenContainer';

import { obtenerConfiguracion } from '../../features/settings/services/configuracionApi';
import {
  crearArticulo,
  editarArticulo,
  terminarArticulo,
} from '../../features/settings/services/articulosApi';

import type { TipoArticuloConfigApi } from '../../types/configuracion';

export function CatalogScreen() {
  const [articulos, setArticulos] = useState<TipoArticuloConfigApi[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [nombre, setNombre] = useState('');
  const [articuloSeleccionado, setArticuloSeleccionado] =
    useState<TipoArticuloConfigApi | null>(null);

  const cargarArticulos = useCallback(async () => {
    try {
      setCargando(true);

      const configuracion = await obtenerConfiguracion();

      setArticulos(configuracion.tiposArticulo);
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message
          : 'No se pudo cargar el catálogo.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarArticulos();
  }, [cargarArticulos]);

  function abrirNuevoArticulo() {
    setArticuloSeleccionado(null);
    setNombre('');
    setModalVisible(true);
  }

  function abrirEdicion(articulo: TipoArticuloConfigApi) {
    setArticuloSeleccionado(articulo);
    setNombre(articulo.nombre);
    setModalVisible(true);
  }

  async function guardarArticulo() {
    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      Alert.alert('Dato requerido', 'Escribe el nombre del artículo.');
      return;
    }

    if (nombreLimpio.length > 100) {
      Alert.alert(
        'Nombre demasiado largo',
        'El nombre no puede superar los 100 caracteres.',
      );
      return;
    }

    try {
      setGuardando(true);

      if (articuloSeleccionado) {
        await editarArticulo(articuloSeleccionado.claveTipoArticulo, {
          nombre: nombreLimpio,
        });

        Alert.alert('Correcto', 'El artículo se actualizó correctamente.');
      } else {
        await crearArticulo({ nombre: nombreLimpio });

        Alert.alert('Correcto', 'El artículo se registró correctamente.');
      }

      setModalVisible(false);
      setNombre('');
      setArticuloSeleccionado(null);

      await cargarArticulos();
    } catch (error) {
      Alert.alert(
        'No se pudo guardar',
        error instanceof Error ? error.message : 'Ocurrió un error.',
      );
    } finally {
      setGuardando(false);
    }
  }

  function confirmarTerminar(articulo: TipoArticuloConfigApi) {
    Alert.alert(
      'Terminar artículo',
      `¿Deseas desactivar "${articulo.nombre}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Desactivar',
          style: 'destructive',
          onPress: () => ejecutarTerminar(articulo),
        },
      ],
    );
  }

  async function ejecutarTerminar(articulo: TipoArticuloConfigApi) {
    try {
      await terminarArticulo(articulo.claveTipoArticulo);

      Alert.alert('Correcto', 'El artículo fue desactivado.');
      await cargarArticulos();
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message
          : 'No se pudo desactivar el artículo.',
      );
    }
  }

  return (
    <ScreenContainer title="Catálogo de artículos">
      {cargando ? (
        <ActivityIndicator size="large" />
      ) : (
        <>
          {articulos.length === 0 ? (
            <Text style={styles.mensaje}>
              No hay artículos registrados.
            </Text>
          ) : (
            articulos.map((articulo) => (
              <View key={articulo.claveTipoArticulo}>
                <ListCard
                  title={articulo.nombre}
                  description={`Clave: ${articulo.claveTipoArticulo}`}
                  badge={{ label: 'Activo', tone: 'green' }}
                />

                <View style={styles.acciones}>
                  <Pressable
                    style={styles.botonEditar}
                    onPress={() => abrirEdicion(articulo)}
                  >
                    <Text style={styles.textoBoton}>Editar</Text>
                  </Pressable>

                  <Pressable
                    style={styles.botonDesactivar}
                    onPress={() => confirmarTerminar(articulo)}
                  >
                    <Text style={styles.textoBoton}>Desactivar</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}

          <PrimaryButton
            label="Agregar artículo"
            onPress={abrirNuevoArticulo}
          />

          <Pressable
            style={styles.botonActualizar}
            onPress={cargarArticulos}
          >
            <Text style={styles.textoActualizar}>
              Actualizar catálogo
            </Text>
          </Pressable>
        </>
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.fondoModal}>
          <View style={styles.contenidoModal}>
            <Text style={styles.tituloModal}>
              {articuloSeleccionado ? 'Editar artículo' : 'Nuevo artículo'}
            </Text>

            <Text style={styles.etiqueta}>Nombre del artículo</Text>

            <TextInput
              style={styles.input}
              value={nombre}
              onChangeText={setNombre}
              placeholderTextColor="AAAAAA"
              placeholder="Ej. Controles"
              maxLength={100}
              editable={!guardando}
              autoFocus
            />

            <View style={styles.botonesModal}>
              <Pressable
                style={styles.botonCancelar}
                onPress={() => setModalVisible(false)}
                disabled={guardando}
              >
                <Text style={styles.textoBoton}>Cancelar</Text>
              </Pressable>

              <Pressable
                style={styles.botonGuardar}
                onPress={guardarArticulo}
                disabled={guardando}
              >
                {guardando ? (
                  <ActivityIndicator color="#aa8989" />
                ) : (
                  <Text style={styles.textoBoton}>
                    Guardar
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  mensaje: {
    textAlign: 'center',
    marginVertical: 20,
    fontSize: 15,
    color: '#868484',
  },
  acciones: {
  position: 'absolute',
  top: 60,
  right: 12,
  flexDirection: 'row',
  gap: 6,
  zIndex: 10,


},

botonEditar: {
  backgroundColor: '#dc5116',
  paddingVertical: 7,
  paddingHorizontal: 14,
  borderRadius: 7,
},

botonDesactivar: {
  backgroundColor: '#d02f0b',
  paddingVertical: 7,
  paddingHorizontal: 14,
  borderRadius: 7,
},

textoBoton: {
  color: '#FFFFFF',
  fontWeight: '600',
  fontSize: 13,
},
  botonActualizar: {
    alignItems: 'center',
    padding: 12,
  },
  textoActualizar: {
    color: '#0a9d47',
    fontWeight: '600',
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  contenidoModal: {
  width: '90%',
  maxWidth: 350,
  backgroundColor: '#0c0404',
  borderRadius: 12,
  padding: 16,
},
  tituloModal: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#f0efef',
  },
  etiqueta: {
    fontSize: 14,
    marginBottom: 8,
    color: '#fff6f6',
  },
  input: {
    borderWidth: 1,
    borderColor: '#fffbfb',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
    color: '#FFFFFF',
    backgroundColor: '1A1A1A',
  },
  botonesModal: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  botonCancelar: {
    backgroundColor: '#777777',
    padding: 12,
    borderRadius: 8,
  },
  botonGuardar: {
    backgroundColor: '#16A34A',
    padding: 12,
    borderRadius: 8,
    minWidth: 85,
    alignItems: 'center',
  },
});
