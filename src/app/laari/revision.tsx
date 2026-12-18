import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, LR } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={LR}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
