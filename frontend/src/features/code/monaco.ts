import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker?worker';

(self as any).MonacoEnvironment = { getWorker: (_: unknown, label: string) => (label === 'typescript' || label === 'javascript' ? new tsWorker() : new editorWorker()) };
loader.config({ monaco });
export { monaco };
