import React from 'react';
import {renderToString} from 'react-dom/server';
import Studio from './Studio.jsx';
export function render(){return renderToString(<Studio/>);}