import React, { useRef, useState } from 'react';

export function BarraPesquisa({ valor, onChange, onPesquisaImediata }) {
  const inputRef = useRef(null);
  const [erroValidacao, setErroValidacao] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    const input = inputRef.current;
    const termo = valor.trim();

    if (termo.length < 2) {
      input.setCustomValidity('Introduz pelo menos 2 caracteres para pesquisar.');
      input.reportValidity();
      setErroValidacao('Introduz pelo menos 2 caracteres.');
      return;
    }

    input.setCustomValidity('');
    setErroValidacao('');
    onPesquisaImediata(termo);
  }

  function handleChange(e) {
    if (inputRef.current) inputRef.current.setCustomValidity('');
    setErroValidacao('');
    onChange(e.target.value);
  }

  return (
    <form className="barra-pesquisa" onSubmit={handleSubmit} noValidate>
      <label htmlFor="pesquisa-input">Pesquisar filmes</label>
      <div className="barra-pesquisa-linha">
        <input
          ref={inputRef}
          id="pesquisa-input"
          name="query"
          type="search"
          placeholder="Ex.: Matrix, Inception, Dune…"
          value={valor}
          onChange={handleChange}
          minLength={2}
          maxLength={100}
          aria-describedby={erroValidacao ? 'pesquisa-erro' : undefined}
        />
        <button type="submit">Pesquisar</button>
      </div>
      {erroValidacao && (
        <span id="pesquisa-erro" className="erro-validacao" role="alert">
          {erroValidacao}
        </span>
      )}
    </form>
  );
}