import { describe, expect, it } from 'vitest'
import { sceneSpec } from '@shared/schema/scene'
import { compileScene, chooseObject } from './scene'
import { sceneExample } from './sceneExamples'
import { studyPage } from './studyPage'

describe('Escenas guiadas por datos', () => {
  it('resuelve la cadena de entradas y salidas del ejemplo musical', () => {
    const lab = compileScene(sceneSpec(sceneExample('rhythm','en')),4)
    expect(lab.controls[0].samples[60]).toBe(120)
    expect(lab.controls[1].samples[1]).toBe(3)
    expect(lab.responses[0].table[101+60]).toBe(0.5)
    expect(lab.responses[1].table[101+60]).toBe(1.5)
  })
  it('cambia grados y etapas y usa recursos locales', () => {
    const ex=sceneExample('orchard','es')
    const lab=studyPage({title:ex.title,language:'es',lab:sceneSpec(ex),scenes:ex.labels.map((title,i)=>({title,asset:ex.assets[i],caption:ex.captions[i]}))}).lab!
    if(lab.id!=='scene') throw Error('scene missing')
    expect(lab.responses[0].table).toHaveLength(4141)
    expect(lab.responses[0].table.at(-1)).toBe(1)
    expect(lab.responses[0].table[78]).toBe(0)
    expect(lab.responses[0].frames.every(v=>v.startsWith('data:image/svg+xml'))).toBe(true)
    expect(JSON.stringify(lab)).not.toContain('tree')
  })
  it('puede crear un tema nuevo sin añadirlo al catálogo', () => {
    const scene = compileScene(sceneSpec({controls:[{min:0,max:20}],responses:[
      {rule:'5*x',effect:'travel'}, {rule:'a/2',effect:'rise'}, {rule:'100-b',effect:'turn'}, {rule:'less',effect:'count'}
    ]}),5)
    expect(scene.responses.map(r=>r.table.at(-1))).toEqual([100,50,50,0])
    expect(chooseObject('Temperatura',0)).toBe('thermometer')
    expect(chooseObject('雨',1)).toBe('rain')
    expect(chooseObject('Unknown',2)).toBe('token3')
  })
  it.each([
    {rule:'x/0'}, {rule:'a+1'}, {rule:'x+k'}, {rule:'eval(x)'}, {rule:'process.exit(1)'}, {rule:'more',unit:'m'},
    {effect:'eval'}, {frames:['tree','https://example.org']}, {states:['only']}, {rule:'both'}
  ])('rechaza peticiones sin sentido o imposibles antes de mostrar la escena', response=>{
    expect(()=>compileScene(sceneSpec({responses:[response]}),2)).toThrow()
  })
})
