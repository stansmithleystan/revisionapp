import { LangRevision } from '../../components/lang/LangRevision';
import { CourseContext, CR } from '../../lib/course';

export default function Revision() {
  return (
    <CourseContext.Provider value={CR}>
      <LangRevision />
    </CourseContext.Provider>
  );
}
