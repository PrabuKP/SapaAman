export interface Contact {
  id: string;
  name: string;
  phone: string;
}

export interface LocationSession {
  lat: number;
  lng: number;
  timestamp: number;
  ownerId: string;
  active: boolean;
}
