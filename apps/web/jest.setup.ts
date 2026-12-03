import '@testing-library/jest-dom';
import { createRequire } from 'node:module';
import { TextDecoder, TextEncoder } from 'node:util';
import { ReadableStream, TransformStream } from 'node:stream/web';
import { MessagePort } from 'node:worker_threads';

Object.assign(globalThis, {
  TextDecoder,
  TextEncoder,
  ReadableStream,
  TransformStream,
  MessagePort,
});

const require = createRequire(import.meta.url);
const { fetch, Headers, Request, Response } = require('undici');

Object.assign(globalThis, {
  fetch,
  Headers,
  Request,
  Response,
});