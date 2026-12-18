import { LangVerbs } from '../../components/lang/LangVerbs';
import { CourseContext, LR } from '../../lib/course';

export default function Verbes() {
  return (
    <CourseContext.Provider value={LR}>
      <LangVerbs />
    </CourseContext.Provider>
  );
}
