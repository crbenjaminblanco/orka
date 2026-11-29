/**
 * Entrada de la API en AWS Lambda (detrás de una Function URL).
 * Antes de cargar la app trae la clave de Gemini de Parameter Store (gratis, cifrada) si hace falta,
 * porque `config/env.js` lee las variables al importarse.
 */
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'
import serverless from 'serverless-http'

if (process.env.GEMINI_PARAMETER && !process.env.GEMINI_API_KEY) {
  try {
    const ssm = new SSMClient({})
    const out = await ssm.send(new GetParameterCommand({ Name: process.env.GEMINI_PARAMETER, WithDecryption: true }))
    process.env.GEMINI_API_KEY = out.Parameter?.Value ?? ''
  } catch (error) {
    // Sin clave el chat de Orka IA queda apagado; el resto de la API funciona igual.
    console.warn(`Sin clave de Gemini (${error.name}). El chat queda desactivado.`)
  }
}

const { createApp } = await import('./app.js')

export const handler = serverless(createApp())
