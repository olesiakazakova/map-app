import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert
} from 'react-native';
import { Linking } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Map } from '../components/Map';
import { useMarkers } from '../contexts/DatabaseContext';
import { useProximityTracking } from '../hooks/useProximityTracking';



export default function MapScreen() {
  const router = useRouter();
  const { markers, addMarker } = useMarkers();

  const {
    location,
    errorMsg,
    notificationsEnabled,
  } = useProximityTracking(markers);

  const handleLongPress = (latitude: number, longitude: number) => {
    try {
      addMarker({
        title: `Место ${markers.length + 1}`,
        latitude,
        longitude,
      });
    } catch (e) {
       Alert.alert('Ошибка', 'Не удалось добавить метку');
    }
  };

  const handleMarkerPress = (id: string) => {
    try {
      router.push(`/marker/${id}`);
    } catch (e) {
      Alert.alert('Ошибка навигации', 'Не удалось открыть экран маркера');
    }
  };

  return (
    <View style={styles.container}>
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {!notificationsEnabled ? (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>
            Уведомления отключены — включите их в настройках, чтобы
            получать уведомления при приближении к меткам
          </Text>
        </View>
      ) : null}

      <Map
        location={location}
        markers={markers}
        onMarkerPress={handleMarkerPress}
        onMapLongPress={handleLongPress}
      />

      <View style={styles.hint}>
        <Text style={styles.hintText}>
          Нажмите на карту, чтобы добавить маркер
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hint: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  hintText: { color: 'white', fontSize: 12 },
  errorBanner: {
    position: 'absolute',
    top: 40,
    left: 16,
    right: 16,
    backgroundColor: '#ffdddd',
    padding: 10,
    borderRadius: 8,
    zIndex: 10,
  },
  errorText: { color: '#a00', textAlign: 'center' },
  settingsButton: {
    alignSelf: 'center',
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#a00',
  },
  settingsLink: { color: '#fff', fontSize: 13 },
  warningBanner: {
    position: 'absolute',
    top: 40,
    left: 16,
    right: 16,
    backgroundColor: '#fff3cd',
    padding: 10,
    borderRadius: 8,
    zIndex: 9,
  },
  warningText: { color: '#664d03', textAlign: 'center' },
});
