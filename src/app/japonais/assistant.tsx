import { LangAssistant } from '../../components/lang/LangAssistant';
import { CourseContext, JA } from '../../lib/course';

export default function Assistant() {
  return (
    <CourseContext.Provider value={JA}>
      <LangAssistant />
    </CourseContext.Provider>
  );
}
