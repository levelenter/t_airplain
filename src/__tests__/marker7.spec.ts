import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { AR_MARKERS, MARKERS } from '../utils/markers'
import { CONTENT_IDS, loadTransforms } from '../utils/contentTransform'
import { useArStore } from '../stores/ar'
import { useContentTransformStore } from '../stores/contentTransform'

it('keeps Marker7 out of the AR marker set but available to the developer preview', () => {
  expect(MARKERS.find((marker) => marker.contentId === '7')?.previewOnly).toBe(true)
  expect(AR_MARKERS.map((marker) => marker.name)).not.toContain('preview_07')
  expect(AR_MARKERS.map((marker) => marker.contentId)).toEqual(['1', '2', '3', '4', '5a', '5b', '6a', '6b'])
})

it('registers the independent wind study and adjustable placement', () => {
  setActivePinia(createPinia())
  expect(MARKERS.map((marker) => marker.contentId)).toEqual([...CONTENT_IDS])
  const ar = useArStore()
  ar.onImageFound('preview_07')
  expect(ar.pendingMarker?.contentId).toBe('7')
  ar.activate('preview_07')
  expect(ar.pendingMarker).toBeNull()
  expect(ar.isActivated('number_06a')).toBe(false)
  const transforms = useContentTransformStore()
  transforms.update('7', { scale: 0.3 })
  expect(JSON.parse(transforms.json)['7'].scale).toBe(0.3)
  expect(loadTransforms()['7'].autoRotate).toBe(false)
})

it('ships a self-contained translucent wind asset with a four-second animation', () => {
  const blob = readFileSync(resolve('public/3dmodels/model7_wind_study.glb'))
  const model = JSON.parse(blob.toString('utf8', 20, 20 + blob.readUInt32LE(12)))
  expect(model.animations.map((clip: { name: string }) => clip.name)).toEqual(['Wind_Study_Loop_4s'])
  expect(model.images).toBeUndefined()
  expect(model.meshes).toHaveLength(20)
  expect(model.extensionsUsed).toContain('KHR_materials_unlit')
  for (const material of model.materials) {
    expect(material.alphaMode).toBe('BLEND')
    expect(material.doubleSided).toBe(true)
    expect(material.extensions?.KHR_materials_unlit).toBeDefined()
  }
})
