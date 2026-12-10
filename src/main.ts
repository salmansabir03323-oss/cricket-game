import './styles/main.css';
import { GameApp } from './gameApp';

const root = document.getElementById('app');
if (!root) throw new Error('App root not found');
new GameApp(root);
