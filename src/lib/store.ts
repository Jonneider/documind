import { get, set } from 'idb-keyval'
import { useSyncExternalStore } from 'react'
import { DEFAULT_SETTINGS, parseSettings } from './settings'
import type { DocumentRecord, Settings, StoredChunk } from './types'

const STORAGE_KEY = 'documind:workspace:v1'

export interface AppState {
  ready: boolean
  documents: DocumentRecord[]
  chunks: StoredChunk[]
  settings: Settings
}

let state: AppState = {
  ready: false,
  documents: [],
  chunks: [],
  settings: DEFAULT_SETTINGS,
}

const listeners = new Set<() => void>()

function emit(next: AppState): void {
  state = next
  for (const listener of listeners) listener()
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getState(): AppState {
  return state
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState)
}

interface PersistedWorkspace {
  documents: DocumentRecord[]
  chunks: StoredChunk[]
  settings: Settings
}

async function persist(): Promise<void> {
  const snapshot: PersistedWorkspace = {
    documents: state.documents,
    chunks: state.chunks,
    settings: state.settings,
  }
  try {
    await set(STORAGE_KEY, snapshot)
  } catch {
    // Sin IndexedDB (modo privado o cuota llena) la sesión sigue en memoria.
  }
}

export async function hydrate(): Promise<void> {
  let saved: PersistedWorkspace | undefined
  try {
    saved = (await get<PersistedWorkspace>(STORAGE_KEY)) ?? undefined
  } catch {
    saved = undefined
  }

  emit({
    ready: true,
    documents: Array.isArray(saved?.documents) ? saved.documents : [],
    chunks: Array.isArray(saved?.chunks) ? saved.chunks : [],
    settings: parseSettings(saved?.settings),
  })
}

export function addDocument(document: DocumentRecord, chunks: StoredChunk[]): void {
  emit({
    ...state,
    documents: [document, ...state.documents],
    chunks: [...chunks, ...state.chunks],
  })
  void persist()
}

export function removeDocument(docId: string): void {
  emit({
    ...state,
    documents: state.documents.filter((document) => document.id !== docId),
    chunks: state.chunks.filter((chunk) => chunk.docId !== docId),
  })
  void persist()
}

export function updateSettings(patch: Partial<Settings>): void {
  emit({ ...state, settings: { ...state.settings, ...patch } })
  void persist()
}

export function updateLlm(patch: Partial<Settings['llm']>): void {
  emit({ ...state, settings: { ...state.settings, llm: { ...state.settings.llm, ...patch } } })
  void persist()
}

export function clearWorkspace(): void {
  emit({ ...state, documents: [], chunks: [] })
  void persist()
}

export function findDocument(docId: string): DocumentRecord | undefined {
  return state.documents.find((document) => document.id === docId)
}

export function totals(): { documents: number; chunks: number; words: number; bytes: number } {
  return state.documents.reduce(
    (accumulator, document) => ({
      documents: accumulator.documents + 1,
      chunks: accumulator.chunks + document.chunkCount,
      words: accumulator.words + document.wordCount,
      bytes: accumulator.bytes + document.size,
    }),
    { documents: 0, chunks: 0, words: 0, bytes: 0 },
  )
}
