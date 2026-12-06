import { useEffect, useState } from 'react';
import { MessageArea } from './MessageArea.tsx';
import {
  loadVehiclesInside,
  type VehicleInside,
  type VehiclesInsideOutcome,
} from './vehicles-inside-api.ts';
import { insideCountText, vehiclesMatching } from './vehicles-inside-list.ts';

export function VehiclesInsideScreen() {
  const [outcome, setOutcome] = useState<VehiclesInsideOutcome>();

  useEffect(() => {
    let open = true;
    void loadVehiclesInside().then((loaded) => open && setOutcome(loaded));
    return () => {
      open = false;
    };
  }, []);

  return (
    <main className="screen">
      <h1 className="screen__title">Vehículos dentro</h1>
      <MessageArea
        error={
          outcome?.kind === 'failed' && (
            <>
              <strong>No se ha podido cargar la lista.</strong> Recarga la página para intentarlo de
              nuevo.
            </>
          )
        }
      />
      {outcome === undefined && (
        <p className="loading" aria-live="polite">
          Cargando…
        </p>
      )}
      {outcome?.kind === 'loaded' && <VehiclesInside vehicles={outcome.vehicles} />}
    </main>
  );
}

function VehiclesInside({ vehicles }: { readonly vehicles: readonly VehicleInside[] }) {
  const [filter, setFilter] = useState('');

  if (vehicles.length === 0) {
    return <p className="empty">No hay vehículos dentro.</p>;
  }
  const shown = vehiclesMatching(vehicles, filter);
  return (
    <div className="vehicles-inside">
      <p className="vehicles-inside__count">{insideCountText(vehicles.length)}</p>
      <div className="field">
        <label className="field__label" htmlFor="plate-filter">
          Buscar matrícula
        </label>
        <input
          id="plate-filter"
          className="field__input"
          type="text"
          value={filter}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(event) => {
            setFilter(event.target.value);
          }}
        />
      </div>
      {shown.length > 0 && <VehiclesTable vehicles={shown} />}
      {/* The status region stays in the page so a screen reader announces the text put in it.
          <output> holds phrasing content only, hence the span. */}
      <output className="vehicles-inside__no-match">
        {shown.length === 0 && (
          <span className="empty">Ningún vehículo dentro coincide con «{filter}».</span>
        )}
      </output>
    </div>
  );
}

function VehiclesTable({ vehicles }: { readonly vehicles: readonly VehicleInside[] }) {
  return (
    <div className="table">
      <table className="table__table" aria-label="Vehículos dentro">
        <thead>
          <tr>
            <th className="table__header" scope="col">
              Matrícula
            </th>
            <th className="table__header" scope="col">
              Entrada
            </th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map(({ plate, entry }) => (
            <tr key={plate} className="table__row">
              <td className="table__cell table__cell--key">{plate}</td>
              <td className="table__cell">{entry}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
