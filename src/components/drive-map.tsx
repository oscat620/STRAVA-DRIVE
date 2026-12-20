import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

import { MapColors } from '@/constants/map-style';
import { bearing, type LatLng } from '@/lib/navigation';
import type { TripPoint } from '@/lib/trips';

type Props = {
  points: TripPoint[];
  // "follow": sigue al coche mientras grabas. "fit": encuadra la ruta entera.
  mode: 'follow' | 'fit';
  style?: ViewStyle;
  bottomPadding?: number;
  // Guiado: la ruta que te propone el navegador y el destino.
  plannedRoute?: LatLng[];
  destination?: LatLng;
  // Vista de conducción: mapa inclinado y girado hacia donde vas.
  driving?: boolean;
};

export type DriveMapHandle = { recenter: () => void };

// Mapa de Apple (iPhone) o Google (Android) con la ruta dibujada encima.
export const DriveMap = forwardRef<DriveMapHandle, Props>(function DriveMap(
  { points, mode, style, bottomPadding = 0, plannedRoute, destination, driving },
  ref,
) {
  const map = useRef<MapView>(null);
  const coords = points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }));
  const last = coords.at(-1);

  const fit = () => {
    if (coords.length < 2) return;
    map.current?.fitToCoordinates(coords, {
      edgePadding: { top: 60, right: 40, bottom: 60 + bottomPadding, left: 40 },
      animated: false,
    });
  };

  useImperativeHandle(ref, () => ({
    recenter: () => {
      if (mode === 'fit') fit();
      else if (last) map.current?.animateCamera({ center: last, zoom: 16 });
    },
  }));

  // Mientras grabas, la cámara sigue al coche (y en el guiado, gira hacia donde vas).
  const prev = coords.length > 1 ? coords[coords.length - 2] : undefined;
  useEffect(() => {
    if (mode !== 'follow' || !last) return;
    if (driving) {
      map.current?.animateCamera(
        {
          center: last,
          zoom: 17,
          pitch: 50,
          ...(prev ? { heading: bearing(prev, last) } : {}),
        },
        { duration: 800 },
      );
    } else {
      map.current?.animateCamera({ center: last, zoom: 16 }, { duration: 500 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, driving, last?.latitude, last?.longitude]);

  return (
    <MapView
      ref={map}
      style={[StyleSheet.absoluteFill, style]}
      showsUserLocation={mode === 'follow'}
      showsPointsOfInterests={false}
      showsBuildings
      showsCompass={false}
      toolbarEnabled={false}
      onMapReady={mode === 'fit' ? fit : undefined}>
      {plannedRoute && plannedRoute.length > 1 && (
        <>
          <Polyline
            coordinates={plannedRoute}
            strokeColor="#1B6FD1"
            strokeWidth={13}
            lineCap="round"
            lineJoin="round"
          />
          <Polyline
            coordinates={plannedRoute}
            strokeColor={MapColors.route}
            strokeWidth={9}
            lineCap="round"
            lineJoin="round"
          />
        </>
      )}
      {destination && (
        <Marker coordinate={destination} anchor={{ x: 0.5, y: 0.5 }}>
          <Text style={styles.flag}>🏁</Text>
        </Marker>
      )}
      {coords.length > 1 && !plannedRoute && (
        <>
          <Polyline
            coordinates={coords}
            strokeColor={MapColors.routeBorder}
            strokeWidth={11}
            lineCap="round"
            lineJoin="round"
          />
          <Polyline
            coordinates={coords}
            strokeColor={MapColors.route}
            strokeWidth={7}
            lineCap="round"
            lineJoin="round"
          />
        </>
      )}
      {mode === 'fit' && coords.length > 1 && (
        <>
          <Marker coordinate={coords[0]} anchor={{ x: 0.5, y: 0.5 }}>
            <Dot color={MapColors.start} />
          </Marker>
          <Marker coordinate={coords[coords.length - 1]} anchor={{ x: 0.5, y: 0.5 }}>
            <Dot color={MapColors.end} />
          </Marker>
        </>
      )}
      {mode === 'follow' && last && (
        <Marker coordinate={last} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={styles.car}>
            <Text style={styles.carEmoji}>🚗</Text>
          </View>
        </Marker>
      )}
    </MapView>
  );
});

function Dot({ color }: { color: string }) {
  return <View style={[styles.dot, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#fff' },
  car: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: MapColors.car,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  carEmoji: { fontSize: 20 },
  flag: { fontSize: 30 },
});

// Mapa pequeño centrado en un sitio (para ver un destino buscado).
export function PlaceMap({ latitude, longitude }: { latitude: number; longitude: number }) {
  return (
    <MapView
      style={StyleSheet.absoluteFill}
      region={{ latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
      showsUserLocation
      showsPointsOfInterests={false}>
      <Marker coordinate={{ latitude, longitude }} pinColor={MapColors.end} />
    </MapView>
  );
}
