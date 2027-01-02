import React from 'react';
import {hydrateRoot} from 'react-dom/client';
import Studio from './Studio.jsx';
import './shell.css';
hydrateRoot(document.getElementById('studio-root'),<Studio/>);