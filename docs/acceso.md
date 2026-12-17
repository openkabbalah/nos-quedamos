# Contraseñas y correos de acceso

## Configuración de Supabase Auth

Usá el origen HTTPS de la aplicación, sin barra final, tanto en Site URL como en `NEXT_PUBLIC_APP_URL`. Reemplazá `<APP_URL>` por ese origen en Redirect URLs y permití estas rutas exactas por entorno.

- `<APP_URL>/auth/restablecer`
- `<APP_URL>/auth/invitacion`
- `<APP_URL>/auth/invitacion?next=/embajador`
- `<APP_URL>/auth/callback?next=%2Fpanel`
- `<APP_URL>/auth/callback?next=%2Fadmin`
- `<APP_URL>/auth/callback?next=%2Fembajador`

En Auth → SMTP Settings activá SMTP propio. Configurá remitente verificado, host, puerto TLS, usuario y contraseña directamente en Supabase. Validá SPF y DKIM. Desactivá el seguimiento de clics y la reescritura de enlaces del proveedor. Revisá Rate Limits y el vencimiento de los códigos. La interfaz espera 60 segundos entre pedidos de recuperación. Los límites reales los impone Supabase.

En el proveedor Email configurá un mínimo de 10 caracteres y activá la protección contra contraseñas filtradas si el plan la incluye. La lista local de claves comunes es orientativa. Probá las políticas con una cuenta de prueba antes de endurecerlas para usuarios existentes.

## Plantillas de correo

Actualizá las tres plantillas al desplegar. Usá el fragmento con TokenHash tal como está escrito. La URL de verificación predeterminada de Supabase (ConfirmationURL) puede consumir el token ante una vista previa. Con estas plantillas el navegador recién verifica el token al pulsar «Continuar». El fragmento queda fuera de la petición HTTP inicial. Los enlaces antiguos que ya fueron consumidos requieren otro envío.

### Reset Password

Asunto sugerido «Restablecé tu contraseña de Nos Quedamos».

```html
<p>Hola, recibimos un pedido para restablecer tu contraseña de Nos Quedamos.</p>
<p><a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}">Elegir una nueva contraseña</a></p>
<p>Cuando se abra la página, tocá Continuar. Este enlace se puede usar una sola vez.</p>
<p>Si no lo pediste, ignorá este correo. Tu contraseña no cambia.</p>
```

### Invite user

```html
<p>Te invitaron a Nos Quedamos. Para entrar, definí tu contraseña.</p>
<p><a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}">Aceptar invitación</a></p>
```

### Magic Link

```html
<p>Para acceder a Nos Quedamos, abrí el enlace y tocá Continuar.</p>
<p>
  <a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}&amp;type=magiclink">Abrir acceso</a>
</p>
<p>Si no lo pediste, ignorá este mensaje.</p>
```

La plantilla Magic Link también cubre invitaciones a cuentas existentes. Conservá RedirectTo para respetar la ruta de invitación. Si el enlace venció y no identifica al destinatario, ingresá el correo invitado para pedir recuperación.

## Verificación

Probá en un entorno de prueba una invitación nueva y otra a una cuenta existente. Abrí cada correo sin tocar Continuar, volvé a abrirlo y completá la operación. Comprobá que el segundo canje se rechace y que el ingreso con contraseña funcione desde otra sesión. Verificá la recuperación de un superadmin, un embajador y un integrante del alojamiento. No compartas enlaces de acceso, códigos ni contraseñas en los registros.
