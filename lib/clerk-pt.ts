import { ptPT } from '@clerk/localizations';

// O pacote pt-PT deixa alguns textos por traduzir (caem para inglês).
export const clerkPt = {
  ...ptPT,
  signIn: {
    ...ptPT.signIn,
    start: {
      ...ptPT.signIn?.start,
      titleCombined: 'Entrar',
      subtitleCombined: 'para continuar em {{applicationName}}',
    },
    resetPassword: {
      ...ptPT.signIn?.resetPassword,
      requiredMessage: 'Por motivos de segurança, é necessário redefinir a sua palavra-passe.',
    },
  },
};
