/**
 * `hidden` es un atributo global válido también en <svg> (los componentes lo alternan con
 * setAttribute/removeAttribute para mostrar íconos), pero los tipos JSX de Astro no lo incluyen.
 */
declare namespace astroHTML.JSX {
  interface SVGAttributes {
    hidden?: boolean | string | undefined | null;
  }
}
