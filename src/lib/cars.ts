import AsyncStorage from '@react-native-async-storage/async-storage';

// Un coche de tu garaje.
export type Car = { id: string; name: string };

const CARS_KEY = 'cars.v1';
const SELECTED_KEY = 'selectedCar.v1';

export async function loadCars(): Promise<Car[]> {
  const raw = await AsyncStorage.getItem(CARS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Car[];
  } catch {
    return [];
  }
}

export async function addCar(name: string): Promise<Car> {
  const car: Car = { id: String(Date.now()), name: name.trim() };
  const cars = await loadCars();
  await AsyncStorage.setItem(CARS_KEY, JSON.stringify([...cars, car]));
  // Si es tu primer coche, lo dejamos elegido directamente.
  if (cars.length === 0) await setSelectedCarId(car.id);
  return car;
}

export async function deleteCar(id: string): Promise<void> {
  const cars = await loadCars();
  await AsyncStorage.setItem(CARS_KEY, JSON.stringify(cars.filter((c) => c.id !== id)));
  if ((await getSelectedCarId()) === id) await AsyncStorage.removeItem(SELECTED_KEY);
}

export async function getSelectedCarId(): Promise<string | null> {
  return AsyncStorage.getItem(SELECTED_KEY);
}

export async function setSelectedCarId(id: string | null): Promise<void> {
  if (id) await AsyncStorage.setItem(SELECTED_KEY, id);
  else await AsyncStorage.removeItem(SELECTED_KEY);
}

export async function getSelectedCar(): Promise<Car | null> {
  const [cars, id] = await Promise.all([loadCars(), getSelectedCarId()]);
  return cars.find((c) => c.id === id) ?? null;
}
