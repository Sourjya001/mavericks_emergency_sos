// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Contacts Store
// CRUD for emergency contacts using AsyncStorage
// ─────────────────────────────────────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/config';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship?: string;
}

/** Load all saved contacts */
export async function getContacts(): Promise<EmergencyContact[]> {
  try {
    const json = await AsyncStorage.getItem(STORAGE_KEYS.CONTACTS);
    return json ? (JSON.parse(json) as EmergencyContact[]) : [];
  } catch {
    return [];
  }
}

/** Save (overwrite) the full contacts list */
export async function saveContacts(
  contacts: EmergencyContact[]
): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.CONTACTS, JSON.stringify(contacts));
}

/** Add a single contact — auto-generates ID */
export async function addContact(
  contact: Omit<EmergencyContact, 'id'>
): Promise<EmergencyContact> {
  const contacts = await getContacts();
  const newContact: EmergencyContact = {
    ...contact,
    id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  };
  await saveContacts([...contacts, newContact]);
  return newContact;
}

/** Remove a contact by ID */
export async function removeContact(id: string): Promise<EmergencyContact[]> {
  const contacts = await getContacts();
  const updated = contacts.filter((c) => c.id !== id);
  await saveContacts(updated);
  return updated;
}

/** Update an existing contact */
export async function updateContact(
  updated: EmergencyContact
): Promise<EmergencyContact[]> {
  const contacts = await getContacts();
  const list = contacts.map((c) => (c.id === updated.id ? updated : c));
  await saveContacts(list);
  return list;
}

/** Get just the phone numbers for SMS sending */
export async function getPhoneNumbers(): Promise<string[]> {
  const contacts = await getContacts();
  return contacts.map((c) => c.phone);
}
