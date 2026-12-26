import './style.css';
import { DCLogic, define, start } from './ecran/moteur-affichage.js';
import { Component } from './ecran/App.js';
import Card from './gabarits/Card.html?raw';
import Scene from './gabarits/Scene.html?raw';
import Main from './gabarits/Main.html?raw';

class CardView extends DCLogic { renderVals() { return { c: this.props.c, size: typeof this.props.s === 'string' ? this.props.s : (this.props.s ?? 15) + 'px' }; } }
class SceneView extends DCLogic { renderVals() { return { l: this.props.l, text: this.props.text }; } }
// Rien à l'écran tant que les jeux gardés ne sont pas lus
class Cartanima extends Component { constructor(props) { super(props); this.state.tab = ''; } }

define('Card', Card, CardView);
define('Scene', Scene, SceneView);
define('Main', Main, Cartanima);
start('Main');
