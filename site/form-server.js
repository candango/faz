// Plays the server, because this site only has files. A real one would be:
//
//   const response = await fetch(form.action, {
//       method: form.method,
//       body: new URLSearchParams(form.values),
//   });
//   return response.json();
export async function save({ values }) {
    const errors = {};
    if (!values.name) errors.name = ["Tell us the name."];
    if (!values.email) errors.email = ["Tell us the email."];
    else if (!values.email.includes("@")) errors.email = ["This is not an email."];
    else if (values.email === "ana@example.com") errors.email = ["Somebody already has this email."];
    return { errors };
}
