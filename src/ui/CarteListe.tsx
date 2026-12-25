import { Children, Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { View } from 'react-native';

/** Aplatis les fragments pour placer un séparateur entre chaque vraie ligne. */
function lignes(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((enfant) =>
    isValidElement(enfant) && enfant.type === Fragment
      ? lignes((enfant as ReactElement<{ children?: ReactNode }>).props.children)
      : [enfant],
  );
}

export interface PropsCarteListe {
  children: ReactNode;
  testID?: string;
  /** `false` dans un conteneur qui a déjà ses marges (feuille). */
  marge?: boolean;
}

/**
 * Groupe de lignes (D41) : carte arrondie sur fond `surface`, lignes séparées
 * par un filet fin. Les marges latérales de l'écran sont incluses.
 */
export function CarteListe({ children, testID, marge = true }: PropsCarteListe) {
  const elements = lignes(children);
  if (elements.length === 0) return null;
  return (
    <View className={`overflow-hidden rounded-carte bg-surface ${marge ? 'mx-ecran' : ''}`} testID={testID}>
      {elements.map((ligne, i) => (
        <Fragment key={i}>
          {i > 0 ? <View className="mx-5 h-px bg-encre/10" /> : null}
          {ligne}
        </Fragment>
      ))}
    </View>
  );
}
