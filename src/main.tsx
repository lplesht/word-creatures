import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import '@fontsource-variable/fredoka/wght.css';
import { App } from './App';
import './style.css';

registerSW({ immediate: true });
render(<App />, document.getElementById('app')!);
